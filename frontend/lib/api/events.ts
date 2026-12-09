import * as z from "zod";
import { requestJson, resolveEventPhotoUrls } from "./request";
import {
  type CreateEventInput,
  type LastMapPosition,
  lastMapPositionSchema,
  type MapEvent,
  mapEventSchema,
  type UpdateEventInput,
} from "./schemas";

export type EventSearchFilters = {
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  labels?: string[];
  visitCompany?: string;
  places?: string[];
};

const eventResponseSchema = z.object({ event: mapEventSchema });

export async function fetchLastMapPosition(authToken: string): Promise<LastMapPosition | null> {
  const data = await requestJson({
    path: "/map-position",
    authToken,
    errorCode: "MAP_POSITION_FETCH_FAILED",
    schema: z.object({ lastMapPosition: lastMapPositionSchema.nullable() }),
  });
  return data.lastMapPosition;
}

export async function saveMapPosition(authToken: string, position: LastMapPosition): Promise<void> {
  await requestJson({
    path: "/map-position",
    method: "PUT",
    authToken,
    jsonBody: position,
    errorCode: "MAP_POSITION_SAVE_FAILED",
    schema: z.unknown(),
  });
}

export async function fetchUserEvents(authToken: string, filters?: EventSearchFilters): Promise<MapEvent[]> {
  const data = await requestJson({
    path: "/events",
    authToken,
    query: { ...filters },
    errorCode: "EVENTS_FETCH_FAILED",
    schema: z.object({ events: z.array(mapEventSchema) }),
  });
  return data.events.map(resolveEventPhotoUrls);
}

export async function fetchEventById(eventId: string, authToken: string): Promise<MapEvent> {
  const data = await requestJson({
    path: `/events/${encodeURIComponent(eventId)}`,
    authToken,
    cache: "no-store",
    errorCode: "EVENTS_FETCH_FAILED",
    schema: eventResponseSchema,
  });
  return resolveEventPhotoUrls(data.event);
}

export async function createEvent(authToken: string, input: CreateEventInput): Promise<MapEvent> {
  const data = await requestJson({
    path: "/events",
    method: "POST",
    authToken,
    jsonBody: input,
    errorCode: "EVENT_CREATE_FAILED",
    schema: eventResponseSchema,
  });
  return resolveEventPhotoUrls(data.event);
}

export async function updateEvent(authToken: string, { eventId, ...changes }: UpdateEventInput): Promise<MapEvent> {
  const data = await requestJson({
    path: `/events/${encodeURIComponent(eventId)}`,
    method: "PATCH",
    authToken,
    jsonBody: changes,
    errorCode: "EVENT_UPDATE_FAILED",
    schema: eventResponseSchema,
  });
  return resolveEventPhotoUrls(data.event);
}

export async function deleteEvent(authToken: string, eventId: string): Promise<void> {
  await requestJson({
    path: `/events/${encodeURIComponent(eventId)}`,
    method: "DELETE",
    authToken,
    errorCode: "EVENT_DELETE_FAILED",
    schema: z.unknown(),
  });
}

export async function lookupShareableUserEmail(authToken: string, email: string): Promise<string | null> {
  const data = await requestJson({
    path: "/events/shareable-users/lookup",
    authToken,
    query: { email },
    cache: "no-store",
    errorCode: "SHARE_LOOKUP_FAILED",
    schema: z.object({ exists: z.boolean(), email: z.string().nullable() }),
  });
  return data.exists ? data.email : null;
}
