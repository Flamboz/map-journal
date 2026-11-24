import { all, get, run } from "../sqlite";
import type { EventPhotoRow } from "../../services/eventModel";

const PHOTO_ORDER = "ORDER BY sort_order ASC, created_at ASC, id ASC";

export async function selectPhotosForEvents(eventIds: string[]): Promise<EventPhotoRow[]> {
  if (eventIds.length === 0) {
    return [];
  }

  return all<EventPhotoRow>(
    `SELECT id, event_id, file_path, created_at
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
    "SELECT id, event_id, file_path, created_at FROM event_photos WHERE id = ? AND event_id = ?",
    [photoId, eventId],
  );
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
}): Promise<void> {
  await run(
    `INSERT INTO event_photos (id, event_id, file_path, sort_order, mime_type, original_name, size_bytes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [photo.id, photo.eventId, photo.filePath, photo.sortOrder, photo.mimeType, photo.originalName, photo.sizeBytes],
  );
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
