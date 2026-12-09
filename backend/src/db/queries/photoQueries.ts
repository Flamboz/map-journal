import { all, get, run } from "../sqlite";
import type { EventPhotoRow } from "../../services/eventModel";

const PHOTO_ORDER = "ORDER BY sort_order ASC, created_at ASC, id ASC";
const PHOTO_COLUMNS = "id, event_id, file_path, display_path, thumb_path, created_at";

export async function selectPhotosForEvents(eventIds: string[]): Promise<EventPhotoRow[]> {
  if (eventIds.length === 0) {
    return [];
  }

  return all<EventPhotoRow>(
    `SELECT ${PHOTO_COLUMNS}
     FROM event_photos
     WHERE event_id IN (${eventIds.map(() => "?").join(",")})
     ${PHOTO_ORDER}`,
    eventIds,
  );
}

export async function selectPhotosForEvent(eventId: string): Promise<EventPhotoRow[]> {
  return selectPhotosForEvents([eventId]);
}

export async function selectPhoto(eventId: string, photoId: string): Promise<EventPhotoRow | null> {
  return get<EventPhotoRow>(
    `SELECT ${PHOTO_COLUMNS} FROM event_photos WHERE id = ? AND event_id = ?`,
    [photoId, eventId],
  );
}

export async function selectPhotoById(photoId: string): Promise<EventPhotoRow | null> {
  return get<EventPhotoRow>(`SELECT ${PHOTO_COLUMNS} FROM event_photos WHERE id = ?`, [photoId]);
}

export async function selectMaxPhotoSortOrder(eventId: string): Promise<number> {
  const row = await get<{ maxSortOrder: number | null }>(
    "SELECT MAX(sort_order) AS maxSortOrder FROM event_photos WHERE event_id = ?",
    [eventId],
  );
  return row?.maxSortOrder ?? 0;
}

export async function insertPhoto(photo: {
  id: string;
  eventId: string;
  filePath: string;
  sortOrder: number;
  mimeType: string;
  originalName: string;
  sizeBytes: number;
  displayPath: string | null;
  thumbPath: string | null;
}): Promise<void> {
  await run(
    `INSERT INTO event_photos (id, event_id, file_path, sort_order, mime_type, original_name, size_bytes, display_path, thumb_path)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      photo.id,
      photo.eventId,
      photo.filePath,
      photo.sortOrder,
      photo.mimeType,
      photo.originalName,
      photo.sizeBytes,
      photo.displayPath,
      photo.thumbPath,
    ],
  );
}

/** Photos that could have resized copies but do not yet, oldest first. */
export async function selectPhotosMissingVariants(): Promise<EventPhotoRow[]> {
  return all<EventPhotoRow>(
    `SELECT ${PHOTO_COLUMNS} FROM event_photos WHERE display_path IS NULL OR thumb_path IS NULL ORDER BY created_at ASC, id ASC`,
  );
}

export async function updatePhotoVariantPaths(photoId: string, displayPath: string, thumbPath: string): Promise<void> {
  await run("UPDATE event_photos SET display_path = ?, thumb_path = ? WHERE id = ?", [displayPath, thumbPath, photoId]);
}

export async function deletePhotos(eventId: string, photoIds: string[]): Promise<void> {
  if (photoIds.length === 0) {
    return;
  }

  await run(`DELETE FROM event_photos WHERE event_id = ? AND id IN (${photoIds.map(() => "?").join(", ")})`, [
    eventId,
    ...photoIds,
  ]);
}

export async function resequencePhotoSortOrder(photoIds: string[]): Promise<void> {
  for (const [index, photoId] of photoIds.entries()) {
    await run("UPDATE event_photos SET sort_order = ? WHERE id = ?", [index + 1, photoId]);
  }
}
