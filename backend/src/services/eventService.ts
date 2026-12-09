import { randomUUID } from "crypto";
import { withTransaction } from "../db/sqlite";
import { getOwnerOnlyFailure } from "../db/queries/eventAccess";
import {
  deleteEventRows,
  type EventFields,
  insertEvent,
  selectAccessibleEventById,
  selectAccessibleEventPositionsInBox,
  selectAccessibleEvents,
  updateEventFields,
  updateEventLocation,
} from "../db/queries/eventQueries";
import { upsertMapPosition } from "../db/queries/mapPositionQueries";
import { deletePhotos, resequencePhotoSortOrder, selectPhotosForEvent, selectPhotosForEvents } from "../db/queries/photoQueries";
import { replaceEventShares } from "../db/queries/shareQueries";
import { deletePhotoFiles, removeEventUploadDirectoryIfEmpty } from "../utils/fileCleanup";
import { reverseGeocodeLocation } from "../utils/geocode";
import { getBoundingBox, getDistanceMeters } from "../utils/geo";
import { isValidLatitude, isValidLongitude } from "../utils/validators";
import { type EventFieldsInput, resolveEventFields } from "./eventInput";
import {
  ALLOWED_VISIT_COMPANIES,
  DEFAULT_PIN_ZOOM,
  type EventDetailsDto,
  type EventDto,
  type EventRow,
  EventVisibility,
  groupPhotosByEvent,
  normalizeLabels,
  parseStoredLabels,
  SAME_PIN_DISTANCE_METERS,
  toEventDto,
} from "./eventModel";
import { getSharedEmailsByEventIds, resolveShareRecipients } from "./eventSharing";
import { failure, ServiceResult, success } from "./serviceResult";

type ListEventsInput = {
  userId: number;
  search?: string;
  labels?: string | string[];
  visitCompany?: string;
  places?: string | string[];
  dateFrom?: string;
  dateTo?: string;
};

type SharingInput = {
  visibility?: EventVisibility;
  sharedWithEmails?: string[];
};

export type CreateEventInput = EventFieldsInput &
  SharingInput & {
    userId: number;
    lat: number;
    lng: number;
  };

export type UpdateEventInput = EventFieldsInput &
  SharingInput & {
    userId: number;
    eventId: string;
    photoIdsToDelete?: string[];
    previewPhotoId?: string | null;
    lat?: number;
    lng?: number;
  };

const EVENT_NOT_FOUND = failure(404, "EVENT_NOT_FOUND", "Event not found.");
const INVALID_COORDINATES = failure(400, "INVALID_COORDINATES", "Valid coordinates are required.");

async function toEventDtos(events: EventRow[]): Promise<EventDto[]> {
  const eventIds = events.map((event) => event.id);
  const photosByEvent = groupPhotosByEvent(await selectPhotosForEvents(eventIds));
  const sharedEmailsByEvent = await getSharedEmailsByEventIds(eventIds);

  return events.map((event) =>
    toEventDto(event, {
      photos: photosByEvent.get(event.id) ?? [],
      sharedWithEmails: sharedEmailsByEvent.get(event.id) ?? [],
    }),
  );
}

async function loadEventDto(eventId: string, userId: number): Promise<EventDto | null> {
  const event = await selectAccessibleEventById(eventId, userId);
  return event ? (await toEventDtos([event]))[0] : null;
}

function toEventFields(event: EventRow): EventFields {
  return {
    name: event.title,
    startDate: event.start_date ?? "",
    endDate: event.end_date,
    description: event.description ?? "",
    rating: event.rating,
    labels: parseStoredLabels(event.labels),
    visitCompany: event.visit_company ?? "",
  };
}

function normalizePlaceFilter(places: string | string[] | undefined): string[] {
  const values = places === undefined ? [] : Array.isArray(places) ? places : places.split(",");
  return [...new Set(values.map((place) => place.trim()).filter(Boolean))];
}

export async function listEventsForUser(input: ListEventsInput): Promise<EventDto[]> {
  const visitCompany = input.visitCompany?.trim();

  const events = await selectAccessibleEvents(input.userId, {
    search: input.search?.trim() || undefined,
    labels: normalizeLabels(input.labels),
    visitCompany: visitCompany && ALLOWED_VISIT_COMPANIES.has(visitCompany) ? visitCompany : undefined,
    cities: normalizePlaceFilter(input.places),
    dateFrom: input.dateFrom?.trim() || undefined,
    dateTo: input.dateTo?.trim() || undefined,
  });

  return toEventDtos(events);
}

export async function getEventByIdForUser(eventId: string, userId: number): Promise<ServiceResult<EventDetailsDto>> {
  const event = await loadEventDto(eventId, userId);
  if (!event) {
    return EVENT_NOT_FOUND;
  }

  const candidates = await selectAccessibleEventPositionsInBox(userId, getBoundingBox(event, SAME_PIN_DISTANCE_METERS));
  const samePinEventIds = candidates
    .filter((candidate) => getDistanceMeters(event, candidate) <= SAME_PIN_DISTANCE_METERS)
    .map((candidate) => candidate.id);

  return success({ ...event, samePinEventIds });
}

export async function createEventForUser(input: CreateEventInput): Promise<ServiceResult<EventDto>> {
  if (!isValidLatitude(input.lat) || !isValidLongitude(input.lng)) {
    return INVALID_COORDINATES;
  }

  const fieldsResult = resolveEventFields(input, null);
  if (!fieldsResult.ok) {
    return fieldsResult;
  }

  const sharingResult = await resolveShareRecipients({
    ownerUserId: input.userId,
    visibility: input.visibility,
    sharedWithEmails: input.sharedWithEmails,
  });
  if (!sharingResult.ok) {
    return sharingResult;
  }

  const eventId = randomUUID();
  // A failed lookup leaves place NULL, so the startup backfill tries again later.
  const names = await reverseGeocodeLocation(input.lat, input.lng);

  await withTransaction(async () => {
    await insertEvent({
      eventId,
      userId: input.userId,
      fields: fieldsResult.value,
      city: names?.city ?? "",
      place: names?.place ?? null,
      lat: input.lat,
      lng: input.lng,
    });
    await replaceEventShares(eventId, sharingResult.value.recipientUserIds);
    await upsertMapPosition(input.userId, { lat: input.lat, lng: input.lng, zoom: DEFAULT_PIN_ZOOM });
  });

  const event = await loadEventDto(eventId, input.userId);
  return event ? success(event) : EVENT_NOT_FOUND;
}

export async function updateEventForUser(input: UpdateEventInput): Promise<ServiceResult<EventDto>> {
  const accessFailure = await getOwnerOnlyFailure(input.eventId, input.userId, "Cannot edit this event.");
  if (accessFailure) {
    return accessFailure;
  }

  const existingEvent = await selectAccessibleEventById(input.eventId, input.userId);
  if (!existingEvent) {
    return EVENT_NOT_FOUND;
  }

  const fieldsResult = resolveEventFields(input, toEventFields(existingEvent));
  if (!fieldsResult.ok) {
    return fieldsResult;
  }

  const existingSharedEmails = (await getSharedEmailsByEventIds([input.eventId])).get(input.eventId) ?? [];
  const sharingResult = await resolveShareRecipients({
    ownerUserId: input.userId,
    visibility: input.visibility ?? (existingSharedEmails.length > 0 ? EventVisibility.ShareWith : EventVisibility.Private),
    sharedWithEmails: input.sharedWithEmails ?? existingSharedEmails,
  });
  if (!sharingResult.ok) {
    return sharingResult;
  }

  const photoOrderResult = await resolvePhotoChanges(input);
  if (!photoOrderResult.ok) {
    return photoOrderResult;
  }

  const locationResult = await resolveLocationChange(input, existingEvent);
  if (!locationResult.ok) {
    return locationResult;
  }

  const newLocation = locationResult.value;
  const { photosToDelete, orderedPhotoIds } = photoOrderResult.value;
  await withTransaction(async () => {
    await updateEventFields(input.eventId, fieldsResult.value);
    if (newLocation) {
      await updateEventLocation(input.eventId, newLocation);
    }
    await replaceEventShares(input.eventId, sharingResult.value.recipientUserIds);
    await deletePhotos(input.eventId, photosToDelete.map((photo) => photo.id));
    await resequencePhotoSortOrder(orderedPhotoIds);
    if (newLocation) {
      await upsertMapPosition(input.userId, { lat: newLocation.lat, lng: newLocation.lng, zoom: DEFAULT_PIN_ZOOM });
    }
  });

  for (const photo of photosToDelete) {
    deletePhotoFiles(photo);
  }
  removeEventUploadDirectoryIfEmpty(input.userId, input.eventId, orderedPhotoIds.length);

  const event = await loadEventDto(input.eventId, input.userId);
  return event ? success(event) : EVENT_NOT_FOUND;
}

async function resolveLocationChange(
  input: UpdateEventInput,
  existingEvent: { lat: number; lng: number },
): Promise<ServiceResult<{ lat: number; lng: number; city: string; place: string | null } | null>> {
  if (input.lat === undefined && input.lng === undefined) {
    return success(null);
  }

  if (input.lat === undefined || input.lng === undefined || !isValidLatitude(input.lat) || !isValidLongitude(input.lng)) {
    return INVALID_COORDINATES;
  }

  if (input.lat === existingEvent.lat && input.lng === existingEvent.lng) {
    return success(null);
  }

  const names = await reverseGeocodeLocation(input.lat, input.lng);
  return success({ lat: input.lat, lng: input.lng, city: names?.city ?? "", place: names?.place ?? null });
}

async function resolvePhotoChanges(input: UpdateEventInput) {
  const existingPhotos = await selectPhotosForEvent(input.eventId);
  const existingPhotoIds = new Set(existingPhotos.map((photo) => photo.id));
  const photoIdsToDelete = new Set(input.photoIdsToDelete ?? []);

  if ([...photoIdsToDelete].some((photoId) => !existingPhotoIds.has(photoId))) {
    return failure(400, "PHOTO_NOT_FOUND", "Photo not found.");
  }

  const remainingPhotoIds = existingPhotos.map((photo) => photo.id).filter((photoId) => !photoIdsToDelete.has(photoId));
  const previewPhotoId = input.previewPhotoId ?? undefined;
  if (previewPhotoId !== undefined && !remainingPhotoIds.includes(previewPhotoId)) {
    return failure(400, "PHOTO_NOT_FOUND", "Photo not found.");
  }

  return success({
    photosToDelete: existingPhotos.filter((photo) => photoIdsToDelete.has(photo.id)),
    orderedPhotoIds:
      previewPhotoId === undefined
        ? remainingPhotoIds
        : [previewPhotoId, ...remainingPhotoIds.filter((photoId) => photoId !== previewPhotoId)],
  });
}

export async function deleteEventForUser(eventId: string, userId: number): Promise<ServiceResult<{ success: true }>> {
  const accessFailure = await getOwnerOnlyFailure(eventId, userId, "Cannot delete this event.");
  if (accessFailure) {
    return accessFailure;
  }

  const photos = await selectPhotosForEvent(eventId);
  await withTransaction(() => deleteEventRows(eventId));

  for (const photo of photos) {
    deletePhotoFiles(photo);
  }
  removeEventUploadDirectoryIfEmpty(userId, eventId, 0);

  return success({ success: true });
}
