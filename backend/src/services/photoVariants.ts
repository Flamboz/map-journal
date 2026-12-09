import path from "path";
import sharp from "sharp";
import type { FastifyBaseLogger } from "fastify";
import { deleteUploadedFile, getUploadsRoot } from "../utils/fileCleanup";

export enum PhotoVariant {
  /** Carousels, previews and the full-screen viewer. */
  Display = "display",
  /** Lists and grids. */
  Thumb = "thumb",
}

export type PhotoVariantPaths = {
  displayPath: string;
  thumbPath: string;
};

export type VariantLogger = Pick<FastifyBaseLogger, "warn">;

/** Longest side in pixels: sharp on a 2x screen at full width, and for a full-width phone list tile. */
const VARIANT_MAX_EDGE: Record<PhotoVariant, number> = {
  [PhotoVariant.Display]: 2048,
  [PhotoVariant.Thumb]: 720,
};

const VARIANT_QUALITY: Record<PhotoVariant, number> = {
  [PhotoVariant.Display]: 80,
  [PhotoVariant.Thumb]: 75,
};

// GIF is left out so animations keep playing from the original.
const RESIZABLE_EXTENSIONS: ReadonlySet<string> = new Set([".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".avif"]);

export function isResizablePhoto(relativePath: string): boolean {
  return RESIZABLE_EXTENSIONS.has(path.extname(relativePath).toLowerCase());
}

/** `user-1/event-x/abc.jpg` → `user-1/event-x/abc.display.webp`, next to the original. */
export function getVariantPath(originalPath: string, variant: PhotoVariant): string {
  const { dir, name } = path.posix.parse(originalPath);
  return path.posix.join(dir, `${name}.${variant}.webp`);
}

/**
 * Writes the display and thumbnail copies of an uploaded photo as WebP. The
 * copies are turned upright from the camera's orientation and carry no
 * metadata, so the GPS position phones embed stays in the original only.
 * Returns null for files that are not resized (videos, GIFs) or that cannot be
 * decoded; those photos keep being served from the original.
 */
export async function createPhotoVariants(originalPath: string, log: VariantLogger): Promise<PhotoVariantPaths | null> {
  if (!isResizablePhoto(originalPath)) {
    return null;
  }

  const uploadsRoot = getUploadsRoot();
  const paths: PhotoVariantPaths = {
    displayPath: getVariantPath(originalPath, PhotoVariant.Display),
    thumbPath: getVariantPath(originalPath, PhotoVariant.Thumb),
  };

  try {
    // failOn "none" accepts slightly damaged files that browsers would still show.
    const image = sharp(path.join(uploadsRoot, originalPath), { failOn: "none" }).rotate();
    const outputs: [PhotoVariant, string][] = [
      [PhotoVariant.Display, paths.displayPath],
      [PhotoVariant.Thumb, paths.thumbPath],
    ];
    await Promise.all(
      outputs.map(([variant, variantPath]) => {
        const maxEdge = VARIANT_MAX_EDGE[variant];
        return image
          .clone()
          .resize({ width: maxEdge, height: maxEdge, fit: "inside", withoutEnlargement: true })
          .webp({ quality: VARIANT_QUALITY[variant] })
          .toFile(path.join(uploadsRoot, variantPath));
      }),
    );
    return paths;
  } catch (error) {
    deleteUploadedFile(paths.displayPath);
    deleteUploadedFile(paths.thumbPath);
    log.warn({ err: error, photo: originalPath }, "Could not create resized photo copies; serving the original");
    return null;
  }
}
