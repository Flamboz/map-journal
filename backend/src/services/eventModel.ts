import { buildSignedUploadUrl } from "../utils/uploadUrls";

export const ALLOWED_LABEL_VALUES: readonly string[] = [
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

export const ALLOWED_VISIT_COMPANY_VALUES: readonly string[] = ["Partner", "Solo", "Friends"];

const ALLOWED_LABELS = new Set(ALLOWED_LABEL_VALUES);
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

export const SAME_PIN_DISTANCE_METERS = 20;

export enum EventVisibility {
  Private = "private",
  ShareWith = "share_with",
}

export enum EventAccessLevel {
  Owner = "owner",
  Shared = "shared",
}

export type EventRow = {
  id: string;
  user_id: number;
  title: string;
  start_date: string | null;
  end_date: string | null;
  description: string | null;
  rating: number | null;
  labels: string | null;
  visit_company: string | null;
  city: string | null;
  place: string | null;
  lat: number;
  lng: number;
  created_at: string;
  owner_email: string | null;
  access_level: EventAccessLevel;
};

export type EventPhotoRow = {
  id: string;
  event_id: string;
  file_path: string;
  display_path: string | null;
  thumb_path: string | null;
  created_at: string;
};

export type EventPhotoDto = {
  id: string;
  path: string;
  url: string;
  /** Resized for carousels and viewers; the original when no copy exists. */
  displayUrl: string;
  /** Resized for lists and grids; the original when no copy exists. */
  thumbUrl: string;
  createdAt: string;
};

export type EventDto = {
  id: string;
  name: string;
  startDate: string | null;
  endDate: string | null;
  description: string;
  rating: number | null;
  labels: string[];
  visitCompany: string;
  city: string;
  /** Neighbourhood or street within the city; "" when unknown. */
  place: string;
  lat: number;
  lng: number;
  createdAt: string;
  photos: EventPhotoDto[];
  accessLevel: EventAccessLevel;
  visibility: EventVisibility;
  ownerEmail: string;
  sharedWithEmails: string[];
};

export type EventDetailsDto = EventDto & {
  samePinEventIds: string[];
};

export function toPhotoDto(photo: EventPhotoRow): EventPhotoDto {
  return {
    id: photo.id,
    path: photo.file_path,
    url: buildSignedUploadUrl(photo.file_path),
    displayUrl: buildSignedUploadUrl(photo.display_path ?? photo.file_path),
    thumbUrl: buildSignedUploadUrl(photo.thumb_path ?? photo.file_path),
    createdAt: photo.created_at,
  };
}

export function groupPhotosByEvent(photos: EventPhotoRow[]): Map<string, EventPhotoDto[]> {
  const photosByEvent = new Map<string, EventPhotoDto[]>();

  for (const photo of photos) {
    const list = photosByEvent.get(photo.event_id) ?? [];
    list.push(toPhotoDto(photo));
    photosByEvent.set(photo.event_id, list);
  }

  return photosByEvent;
}

export function toEventDto(
  event: EventRow,
  related: { photos: EventPhotoDto[]; sharedWithEmails: string[] },
): EventDto {
  const isOwner = event.access_level === EventAccessLevel.Owner;

  return {
    id: event.id,
    name: event.title,
    startDate: event.start_date,
    endDate: event.end_date,
    description: event.description ?? "",
    rating: event.rating,
    labels: parseStoredLabels(event.labels),
    visitCompany: event.visit_company ?? "",
    city: event.city ?? "",
    place: event.place ?? "",
    lat: event.lat,
    lng: event.lng,
    createdAt: event.created_at,
    photos: related.photos,
    accessLevel: event.access_level,
    visibility: related.sharedWithEmails.length > 0 ? EventVisibility.ShareWith : EventVisibility.Private,
    ownerEmail: event.owner_email ?? "",
    sharedWithEmails: isOwner ? related.sharedWithEmails : [],
  };
}

export function parseStoredLabels(rawLabels: string | null): string[] {
  if (!rawLabels) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(rawLabels);
    return Array.isArray(parsed) ? parsed.filter((label): label is string => typeof label === "string") : [];
  } catch {
    return [];
  }
}

export function normalizeLabels(labels: unknown): string[] {
  const rawLabels = typeof labels === "string" ? labels.split(",") : Array.isArray(labels) ? labels : [];
  const allowedLabels = rawLabels
    .filter((label): label is string => typeof label === "string")
    .map((label) => label.trim())
    .filter((label) => ALLOWED_LABELS.has(label));

  return Array.from(new Set(allowedLabels));
}

export function normalizeEventVisibility(value: unknown): EventVisibility {
  return value === EventVisibility.ShareWith ? EventVisibility.ShareWith : EventVisibility.Private;
}
