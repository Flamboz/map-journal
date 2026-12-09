import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import { pipeline } from "stream/promises";
import { getOwnerOnlyFailure } from "../db/queries/eventAccess";
import {
  deletePhotos,
  insertPhoto,
  resequencePhotoSortOrder,
  selectMaxPhotoSortOrder,
  selectPhoto,
  selectPhotosForEvent,
} from "../db/queries/photoQueries";
import { deletePhotoFiles, getEventUploadDirectory, removeEventUploadDirectoryIfEmpty } from "../utils/fileCleanup";
import { ALLOWED_UPLOAD_EXTENSIONS, type EventPhotoDto, toPhotoDto } from "./eventModel";
import { createPhotoVariants, type VariantLogger } from "./photoVariants";
import { failure, ServiceResult, success } from "./serviceResult";

export type UploadPart = {
  type: string;
  mimetype?: string;
  filename?: string;
  file?: NodeJS.ReadableStream;
};

type StoredPhoto = { id: string; file_path: string; display_path: string | null; thumb_path: string | null };

function getAllowedUploadExtension(mimetype: string, filename: string): string | null {
  const mediaKind = mimetype.startsWith("image/") ? "image" : mimetype.startsWith("video/") ? "video" : null;
  if (!mediaKind) {
    return null;
  }

  const extension = path.extname(filename).toLowerCase();
  return ALLOWED_UPLOAD_EXTENSIONS[mediaKind].has(extension) ? extension : null;
}

async function writeUploadPart(file: NodeJS.ReadableStream, absoluteFilePath: string): Promise<number> {
  const tempFilePath = `${absoluteFilePath}.part`;
  let sizeBytes = 0;
  file.on("data", (chunk: Buffer) => {
    sizeBytes += chunk.length;
  });

  try {
    await pipeline(file, fs.createWriteStream(tempFilePath, { flags: "w" }));
    await fs.promises.rename(tempFilePath, absoluteFilePath);
  } catch (error) {
    await fs.promises.rm(tempFilePath, { force: true });
    throw error;
  }

  return sizeBytes;
}

async function discardStoredPhotos(userId: number, eventId: string, photos: StoredPhoto[]): Promise<void> {
  await deletePhotos(eventId, photos.map((photo) => photo.id));
  for (const photo of photos) {
    deletePhotoFiles(photo);
  }

  removeEventUploadDirectoryIfEmpty(userId, eventId, (await selectPhotosForEvent(eventId)).length);
}

export async function uploadEventPhotosForUser(
  eventId: string,
  userId: number,
  parts: AsyncIterable<UploadPart>,
  log: VariantLogger,
): Promise<ServiceResult<EventPhotoDto[]>> {
  const accessFailure = await getOwnerOnlyFailure(eventId, userId, "Cannot upload photos to this event.");
  if (accessFailure) {
    return accessFailure;
  }

  const uploadDir = getEventUploadDirectory(userId, eventId);
  await fs.promises.mkdir(uploadDir, { recursive: true });

  let sortOrder = await selectMaxPhotoSortOrder(eventId);
  const storedPhotos: StoredPhoto[] = [];

  try {
    for await (const part of parts) {
      if (part.type !== "file" || !part.file) {
        continue;
      }

      const mimetype = part.mimetype ?? "";
      const extension = getAllowedUploadExtension(mimetype, part.filename ?? "");
      if (!extension) {
        await discardStoredPhotos(userId, eventId, storedPhotos);
        return failure(400, "INVALID_FILE_TYPE", "Only image and video files (for example JPG, PNG, MP4) are allowed.");
      }

      const storedFileName = `${randomUUID()}${extension}`;
      const sizeBytes = await writeUploadPart(part.file, path.join(uploadDir, storedFileName));
      const filePath = path.posix.join(`user-${userId}`, `event-${eventId}`, storedFileName);
      const variants = await createPhotoVariants(filePath, log);
      const photo: StoredPhoto = {
        id: randomUUID(),
        file_path: filePath,
        display_path: variants?.displayPath ?? null,
        thumb_path: variants?.thumbPath ?? null,
      };

      sortOrder += 1;
      await insertPhoto({
        id: photo.id,
        eventId,
        filePath,
        sortOrder,
        mimeType: mimetype,
        originalName: part.filename || storedFileName,
        sizeBytes,
        displayPath: photo.display_path,
        thumbPath: photo.thumb_path,
      });
      storedPhotos.push(photo);
    }
  } catch (error) {
    await discardStoredPhotos(userId, eventId, storedPhotos);
    throw error;
  }

  if (storedPhotos.length === 0) {
    removeEventUploadDirectoryIfEmpty(userId, eventId, (await selectPhotosForEvent(eventId)).length);
    return failure(400, "NO_PHOTOS", "At least one photo file is required.");
  }

  const storedIds = new Set(storedPhotos.map((photo) => photo.id));
  const photos = await selectPhotosForEvent(eventId);
  return success(photos.filter((photo) => storedIds.has(photo.id)).map(toPhotoDto));
}

export async function deleteEventPhotoForUser(
  eventId: string,
  photoId: string,
  userId: number,
): Promise<ServiceResult<EventPhotoDto[]>> {
  const accessFailure = await getOwnerOnlyFailure(eventId, userId, "Cannot edit this event.");
  if (accessFailure) {
    return accessFailure;
  }

  const existingPhoto = await selectPhoto(eventId, photoId);
  if (!existingPhoto) {
    return failure(404, "PHOTO_NOT_FOUND", "Photo not found.");
  }

  await deletePhotos(eventId, [photoId]);
  deletePhotoFiles(existingPhoto);

  const remainingPhotos = await selectPhotosForEvent(eventId);
  await resequencePhotoSortOrder(remainingPhotos.map((photo) => photo.id));
  removeEventUploadDirectoryIfEmpty(userId, eventId, remainingPhotos.length);

  return success(remainingPhotos.map(toPhotoDto));
}
