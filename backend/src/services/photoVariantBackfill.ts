import fs from "fs";
import path from "path";
import type { FastifyBaseLogger } from "fastify";
import { selectPhotoById, selectPhotosMissingVariants, updatePhotoVariantPaths } from "../db/queries/photoQueries";
import { deletePhotoFiles, getUploadsRoot } from "../utils/fileCleanup";
import { createPhotoVariants, isResizablePhoto } from "./photoVariants";

/**
 * Runs in the server rather than as a script because the database lives in its
 * memory: a second process writing the same file would be overwritten.
 */
export async function backfillPhotoVariants(log: FastifyBaseLogger): Promise<void> {
  const photos = (await selectPhotosMissingVariants()).filter((photo) => isResizablePhoto(photo.file_path));
  if (photos.length === 0) {
    return;
  }

  log.info({ count: photos.length }, "Creating resized copies of existing photos");
  let createdCount = 0;

  for (const photo of photos) {
    if (!fs.existsSync(path.join(getUploadsRoot(), photo.file_path))) {
      continue;
    }

    const variants = await createPhotoVariants(photo.file_path, log);
    if (!variants) {
      continue;
    }

    // The photo may have been deleted while its copies were being made.
    if (!(await selectPhotoById(photo.id))) {
      deletePhotoFiles({ file_path: photo.file_path, display_path: variants.displayPath, thumb_path: variants.thumbPath });
      continue;
    }

    await updatePhotoVariantPaths(photo.id, variants.displayPath, variants.thumbPath);
    createdCount += 1;
  }

  log.info({ created: createdCount, skipped: photos.length - createdCount }, "Finished creating resized photo copies");
}
