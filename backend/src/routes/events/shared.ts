import { buildSignedUploadUrl } from "../../utils/uploadUrls";

export type UserQuerystring = {
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  labels?: string | string[];
  visitCompany?: string;
};

export type CreateEventBody = {
  name?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  rating?: number | string;
  labels?: string[];
  visitCompany?: string;
  lat?: number;
  lng?: number;
  visibility?: string;
  sharedWithEmails?: string[];
};

export type UpdateEventBody = {
  name?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  rating?: number | string | null;
  labels?: string[];
  visitCompany?: string;
  visibility?: string;
  sharedWithEmails?: string[];
  photoIdsToDelete?: string[];
  previewPhotoId?: string | null;
};

export type EventParams = {
  eventId?: string;
};

export type EventPhotoParams = {
  eventId?: string;
  photoId?: string;
};

export type EventPhotosTableColumn = {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
};

export type EventRow = {
  id: string;
  user_id: number;
  title: string;
  start_date?: string | null;
  end_date?: string | null;
  description?: string | null;
  rating?: number | null;
  labels?: string | null;
  visit_company?: string | null;
  city?: string | null;
  lat: number;
  lng: number;
  created_at: string;
  owner_email?: string | null;
  access_level?: "owner" | "shared" | null;
};

export type EventPhotoRow = {
  id: string;
  event_id: string;
  file_path: string;
  sort_order?: number | null;
  created_at: string;
};

export type NormalizedEventPhoto = {
  id: string;
  path: string;
  url: string;
  createdAt: string;
};

type NormalizeEventRowsOptions = {
  photosByEvent?: Map<string, NormalizedEventPhoto[]>;
  sharedEmailsByEvent?: Map<string, string[]>;
  requestUserId?: number;
};

export const ALLOWED_LABEL_VALUES: string[] = [
  "Cafe",
  "Museum",
  "Gallery",
  "Lake",
  "Trip",
  "Excursion",
  "Hike",
  "Ski",
  "Concert",
  "Festival",
  "Performance",
  "Cinema",
  "Party",
  "Sport",
  "Meeting",
];

const ALLOWED_LABELS = new Set(ALLOWED_LABEL_VALUES);

export const ALLOWED_VISIT_COMPANY_VALUES: string[] = ["Partner", "Solo", "Friends"];

export const ALLOWED_VISIT_COMPANIES = new Set(ALLOWED_VISIT_COMPANY_VALUES);

export const EVENT_NAME_MAX_LENGTH = 200;
export const EVENT_DESCRIPTION_MAX_LENGTH = 5000;

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const MAX_UPLOAD_FILES = 20;

export const ALLOWED_UPLOAD_EXTENSIONS: Record<"image" | "video", ReadonlySet<string>> = {
  image: new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".heif", ".avif"]),
  video: new Set([".mp4", ".webm", ".mov", ".m4v", ".ogg"]),
};
export const DEFAULT_PIN_ZOOM = 13;
export const PRIVATE_VISIBILITY = "private";
export const SHARE_WITH_VISIBILITY = "share_with";

export function groupPhotosByEvent(
  photos: EventPhotoRow[],
): Map<string, Array<{ id: string; path: string; url: string; createdAt: string }>> {
  const photosByEvent = new Map<string, NormalizedEventPhoto[]>();

  for (const photo of photos) {
    const list = photosByEvent.get(photo.event_id) ?? [];
    list.push({
      id: photo.id,
      path: photo.file_path,
      url: buildSignedUploadUrl(photo.file_path),
      createdAt: photo.created_at,
    });
    photosByEvent.set(photo.event_id, list);
  }

  return photosByEvent;
}

export function normalizeEventRows(events: EventRow[], options: NormalizeEventRowsOptions = {}) {
  const photosByEvent = options.photosByEvent ?? new Map();
  const sharedEmailsByEvent = options.sharedEmailsByEvent ?? new Map();

  return events.map((event) => {
    const isOwner =
      event.access_level !== "shared" &&
      options.requestUserId !== undefined &&
      Number(event.user_id) === options.requestUserId;
    const sharedWithEmails = sharedEmailsByEvent.get(event.id) ?? [];

    return {
      id: event.id,
      user_id: event.user_id,
      title: event.title,
      name: event.title,
      startDate: event.start_date ?? null,
      endDate: event.end_date ?? null,
      description: event.description ?? "",
      rating: event.rating ?? null,
      labels: parseEventLabels(event.labels),
      visitCompany: event.visit_company || "",
      city: event.city || "",
      lat: event.lat,
      lng: event.lng,
      created_at: event.created_at,
      photos: photosByEvent.get(event.id) ?? [],
      accessLevel: isOwner ? "owner" : "shared",
      visibility: sharedWithEmails.length > 0 ? SHARE_WITH_VISIBILITY : PRIVATE_VISIBILITY,
      ownerEmail: event.owner_email ?? "",
      sharedWithEmails: isOwner ? sharedWithEmails : [],
    };
  });
}

function parseEventLabels(rawLabels?: string | null): string[] {
  if (!rawLabels) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawLabels);
    return Array.isArray(parsed) ? parsed.filter((label): label is string => typeof label === "string") : [];
  } catch {
    return [];
  }
}

export function normalizeLabels(labels: unknown): string[] {
  if (!Array.isArray(labels)) {
    return [];
  }

  return labels
    .filter((label): label is string => typeof label === "string")
    .map((label) => label.trim())
    .filter((label) => ALLOWED_LABELS.has(label));
}

function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function parseEventId(eventId: string | undefined): string | null {
  if (!eventId || !isValidUuid(eventId)) {
    return null;
  }

  return eventId;
}

export function parsePhotoId(photoId: string | undefined): string | null {
  if (!photoId || !isValidUuid(photoId)) {
    return null;
  }

  return photoId;
}
