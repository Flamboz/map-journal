import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import { pipeline } from "stream/promises";
import { all, get, run, type SqlValue } from "../db/sqlite";
import { getOrderedPhotoIds, resequencePhotoSortOrder } from "../db/queries/photoQueries";
import {
  deleteUploadedFile,
  getUploadsRoot,
  removeEventUploadDirectory,
  removeUserDirectoryIfEmpty,
} from "../utils/fileCleanup";
import { ALLOWED_UPLOAD_EXTENSIONS, EventPhotosTableColumn } from "../routes/events/shared";
import { getOwnerOnlyFailure } from "../db/queries/eventAccess";
import { buildSignedUploadUrl } from "../utils/uploadUrls";
import { failure, ServiceResult, success } from "./serviceResult";

export type UploadPart = {
  type: string;
  mimetype?: string;
  filename?: string;
  file?: NodeJS.ReadableStream;
  toBuffer?: () => Promise<Buffer>;
};

type UploadedPhoto = { id: string; path: string; url: string; createdAt: string };

function getAllowedUploadExtension(mimetype: string, filename: string): string | null {
  const mediaKind = mimetype.startsWith("image/") ? "image" : mimetype.startsWith("video/") ? "video" : null;
  if (!mediaKind) {
    return null;
  }

  const extension = path.extname(filename).toLowerCase();
  return ALLOWED_UPLOAD_EXTENSIONS[mediaKind].has(extension) ? extension : null;
}

async function writeUploadPart(part: UploadPart, absoluteFilePath: string): Promise<number> {
  if (part.file && typeof part.file.pipe === "function") {
    const tempFilePath = `${absoluteFilePath}.part`;
    let sizeBytes = 0;
    part.file.on("data", (chunk: Buffer) => {
      sizeBytes += chunk.length;
    });

    try {
      await pipeline(part.file, fs.createWriteStream(tempFilePath, { flags: "w" }));
      await fs.promises.rename(tempFilePath, absoluteFilePath);
    } catch (error) {
      await fs.promises.unlink(tempFilePath).catch(() => undefined);
      throw error;
    }

    return sizeBytes;
  }

  if (typeof part.toBuffer === "function") {
    const fileBuffer = await part.toBuffer();
    await fs.promises.writeFile(absoluteFilePath, fileBuffer);
    return fileBuffer.length;
  }

  throw new Error("Uploaded part is not a file stream.");
}

async function discardUploadedPhotos(userId: number, eventId: string, photos: UploadedPhoto[]): Promise<void> {
  for (const photo of photos) {
    await run("DELETE FROM event_photos WHERE id = ?", [photo.id]);
    deleteUploadedFile(photo.path);
  }

  if ((await getOrderedPhotoIds(eventId)).length === 0) {
    removeEventUploadDirectory(userId, eventId);
    removeUserDirectoryIfEmpty(userId);
  }
}

export async function uploadEventPhotosForUser(
  eventId: string,
  userId: number,
  parts: AsyncIterable<UploadPart>,
): Promise<ServiceResult<UploadedPhoto[]>> {
  const accessFailure = await getOwnerOnlyFailure(eventId, userId, "Cannot upload photos to this event.");
  if (accessFailure) {
    return accessFailure;
  }

  const uploadDir = path.join(getUploadsRoot(), `user-${userId}`, `event-${eventId}`);
  await fs.promises.mkdir(uploadDir, { recursive: true });

  const eventPhotosColumns = (await all("PRAGMA table_info(event_photos)")) as EventPhotosTableColumn[];
  const eventPhotosColumnSet = new Set(eventPhotosColumns.map((column) => column.name));

  const maxSortOrderResult = (await get("SELECT MAX(sort_order) AS maxSortOrder FROM event_photos WHERE event_id = ?", [
    eventId,
  ])) as { maxSortOrder?: number | null } | null;
  let nextSortOrder = Number(maxSortOrderResult?.maxSortOrder ?? 0);

  const uploadedPhotos: UploadedPhoto[] = [];

  try {
    for await (const part of parts) {
      if (part.type !== "file") {
        continue;
      }

      const mimetype = (part.mimetype || "").toString();
      const extension = getAllowedUploadExtension(mimetype, part.filename || "");
      if (!extension) {
        await discardUploadedPhotos(userId, eventId, uploadedPhotos);
        return failure(400, "INVALID_FILE_TYPE", "Only image and video files (for example JPG, PNG, MP4) are allowed.");
      }

      const storedFileName = `${randomUUID()}${extension}`;
      const sizeBytes = await writeUploadPart(part, path.join(uploadDir, storedFileName));
      const relativePath = path.posix.join(`user-${userId}`, `event-${eventId}`, storedFileName);

      const insertPayload: Record<string, SqlValue> = {
        id: randomUUID(),
        event_id: eventId,
        file_path: relativePath,
      };

      if (eventPhotosColumnSet.has("sort_order")) {
        nextSortOrder += 1;
        insertPayload.sort_order = nextSortOrder;
      }

      if (eventPhotosColumnSet.has("secure_url")) {
        insertPayload.secure_url = `/uploads/${relativePath}`;
      }

      if (eventPhotosColumnSet.has("url")) {
        insertPayload.url = `/uploads/${relativePath}`;
      }

      if (eventPhotosColumnSet.has("public_id")) {
        insertPayload.public_id = `event-${eventId}-${storedFileName}`;
      }

      if (eventPhotosColumnSet.has("mime_type")) {
        insertPayload.mime_type = mimetype;
      }

      if (eventPhotosColumnSet.has("original_name")) {
        insertPayload.original_name = part.filename || storedFileName;
      }

      if (eventPhotosColumnSet.has("size_bytes")) {
        insertPayload.size_bytes = sizeBytes;
      }

      for (const column of eventPhotosColumns) {
        const isRequiredWithoutDefault = column.notnull === 1 && column.dflt_value === null && column.pk === 0;
        const isMissingValue = insertPayload[column.name] === undefined;
        if (!isRequiredWithoutDefault || !isMissingValue) {
          continue;
        }

        const normalizedType = (column.type || "").toUpperCase();
        if (normalizedType.includes("INT") || normalizedType.includes("REAL") || normalizedType.includes("NUM")) {
          insertPayload[column.name] = 0;
        } else {
          insertPayload[column.name] = "";
        }
      }

      const insertColumns = Object.keys(insertPayload);
      const insertValues = insertColumns.map((columnName) => insertPayload[columnName]);
      const placeholders = insertColumns.map(() => "?").join(", ");

      await run(`INSERT INTO event_photos (${insertColumns.join(", ")}) VALUES (${placeholders})`, insertValues);

      const photo = (await get("SELECT id, file_path, created_at FROM event_photos WHERE id = ?", [insertPayload.id])) as
        | { id: string; file_path: string; created_at: string }
        | null;

      if (photo) {
        uploadedPhotos.push({
          id: photo.id,
          path: photo.file_path,
          url: buildSignedUploadUrl(photo.file_path),
          createdAt: photo.created_at,
        });
      }
    }
  } catch (error) {
    await discardUploadedPhotos(userId, eventId, uploadedPhotos);
    throw error;
  }

  if (uploadedPhotos.length === 0) {
    return failure(400, "NO_PHOTOS", "At least one photo file is required.");
  }

  return success(uploadedPhotos);
}

export async function deleteEventPhotoForUser(
  eventId: string,
  photoId: string,
  userId: number,
): Promise<ServiceResult<UploadedPhoto[]>> {
  const accessFailure = await getOwnerOnlyFailure(eventId, userId, "Cannot edit this event.");
  if (accessFailure) {
    return accessFailure;
  }

  const existingPhoto = (await get("SELECT id, event_id, file_path FROM event_photos WHERE id = ? AND event_id = ?", [
    photoId,
    eventId,
  ])) as { id: string; event_id: string; file_path: string } | null;

  if (!existingPhoto) {
    return failure(404, "PHOTO_NOT_FOUND", "Photo not found.");
  }

  await run("DELETE FROM event_photos WHERE id = ?", [photoId]);
  deleteUploadedFile(existingPhoto.file_path);

  const remainingPhotos = await getOrderedPhotoIds(eventId);
  if (remainingPhotos.length === 0) {
    removeEventUploadDirectory(userId, eventId);
    removeUserDirectoryIfEmpty(userId);
  }

  await resequencePhotoSortOrder(remainingPhotos.map((photo) => photo.id));

  const orderedPhotos = (await all(
    `SELECT id, file_path, created_at
     FROM event_photos
     WHERE event_id = ?
     ORDER BY sort_order ASC, created_at ASC, id ASC`,
    [eventId],
  )) as Array<{ id: string; file_path: string; created_at: string }>;

  return success(
    orderedPhotos.map((photo) => ({
      id: photo.id,
      path: photo.file_path,
      url: buildSignedUploadUrl(photo.file_path),
      createdAt: photo.created_at,
    })),
  );
}

export async function setPreviewPhotoForUser(
  eventId: string,
  photoId: string,
  userId: number,
): Promise<ServiceResult<UploadedPhoto[]>> {
  const accessFailure = await getOwnerOnlyFailure(eventId, userId, "Cannot edit this event.");
  if (accessFailure) {
    return accessFailure;
  }

  const existingPhoto = await get("SELECT id FROM event_photos WHERE id = ? AND event_id = ?", [photoId, eventId]);
  if (!existingPhoto) {
    return failure(404, "PHOTO_NOT_FOUND", "Photo not found.");
  }

  const allEventPhotos = await getOrderedPhotoIds(eventId);
  const orderedPhotoIds = [photoId, ...allEventPhotos.map((photo) => photo.id).filter((id) => id !== photoId)];
  await resequencePhotoSortOrder(orderedPhotoIds);

  const orderedPhotos = (await all(
    `SELECT id, file_path, created_at
     FROM event_photos
     WHERE event_id = ?
     ORDER BY sort_order ASC, created_at ASC, id ASC`,
    [eventId],
  )) as Array<{ id: string; file_path: string; created_at: string }>;

  return success(
    orderedPhotos.map((photo) => ({
      id: photo.id,
      path: photo.file_path,
      url: buildSignedUploadUrl(photo.file_path),
      createdAt: photo.created_at,
    })),
  );
}
