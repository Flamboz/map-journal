import * as z from "zod";
import { buildApiUrl, buildAuthHeaders, requestJson, resolvePhotoUrls } from "./request";
import { createApiClientError, toApiClientError } from "./errors";
import { eventPhotoSchema, type MapEventPhoto } from "./schemas";

const photosResponseSchema = z.object({ photos: z.array(eventPhotoSchema) });

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function uploadEventPhotos(
  authToken: string,
  eventId: string,
  files: File[],
  onProgress?: (progress: { loaded: number; total: number }) => void,
): Promise<MapEventPhoto[]> {
  if (files.length === 0) return [];

  const formData = new FormData();
  for (const file of files) {
    formData.append("photos", file);
  }

  return new Promise<MapEventPhoto[]>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", buildApiUrl(`/events/${encodeURIComponent(eventId)}/photos`));
    for (const [header, value] of Object.entries(buildAuthHeaders(authToken))) {
      xhr.setRequestHeader(header, value);
    }

    xhr.onload = () => {
      const body = parseJson(xhr.responseText);
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(toApiClientError(xhr.status, body, "EVENT_PHOTOS_UPLOAD_FAILED"));
        return;
      }

      const parsed = photosResponseSchema.safeParse(body);
      if (!parsed.success) {
        reject(createApiClientError("EVENT_PHOTOS_UPLOAD_FAILED", { status: xhr.status }));
        return;
      }

      resolve(resolvePhotoUrls(parsed.data.photos));
    };

    xhr.onerror = () => reject(createApiClientError("EVENT_PHOTOS_UPLOAD_FAILED"));
    xhr.upload?.addEventListener("progress", (progressEvent: ProgressEvent) => {
      if (progressEvent.lengthComputable && onProgress) {
        onProgress({ loaded: progressEvent.loaded, total: progressEvent.total });
      }
    });

    xhr.send(formData);
  });
}

export async function deleteEventPhoto(authToken: string, eventId: string, photoId: string): Promise<MapEventPhoto[]> {
  const data = await requestJson({
    path: `/events/${encodeURIComponent(eventId)}/photos/${encodeURIComponent(photoId)}`,
    method: "DELETE",
    authToken,
    errorCode: "EVENT_PHOTO_DELETE_FAILED",
    schema: photosResponseSchema,
  });
  return resolvePhotoUrls(data.photos);
}
