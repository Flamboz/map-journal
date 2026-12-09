import fs from "fs";
import path from "path";

export function getUploadsRoot(): string {
  return process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads");
}

export function getEventUploadDirectory(userId: number, eventId: string): string {
  return path.join(getUploadsRoot(), `user-${userId}`, `event-${eventId}`);
}

export function deleteUploadedFile(relativePath: string) {
  fs.rmSync(path.join(getUploadsRoot(), relativePath), { force: true });
}

/** Removes a photo's original and any resized copies. */
export function deletePhotoFiles(photo: { file_path: string; display_path: string | null; thumb_path: string | null }) {
  for (const relativePath of [photo.file_path, photo.display_path, photo.thumb_path]) {
    if (relativePath) deleteUploadedFile(relativePath);
  }
}

export function removeEventUploadDirectoryIfEmpty(userId: number, eventId: string, remainingPhotoCount: number) {
  if (remainingPhotoCount > 0) {
    return;
  }

  fs.rmSync(getEventUploadDirectory(userId, eventId), { recursive: true, force: true });

  const userUploadDirectory = path.join(getUploadsRoot(), `user-${userId}`);
  if (fs.existsSync(userUploadDirectory) && fs.readdirSync(userUploadDirectory).length === 0) {
    fs.rmdirSync(userUploadDirectory);
  }
}
