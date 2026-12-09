import type { CreateEventInput, UpdateEventInput } from "../../services/eventService";
import { parseUuid } from "../../utils/validators";

export type EventListQuerystring = {
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  labels?: string | string[];
  visitCompany?: string;
  places?: string | string[];
};

export type CreateEventBody = Omit<CreateEventInput, "userId">;

export type UpdateEventBody = Omit<UpdateEventInput, "userId" | "eventId">;

export type EventParams = {
  eventId?: string;
};

export type EventPhotoParams = {
  eventId?: string;
  photoId?: string;
};

export function parseEventId(eventId: string | undefined): string | null {
  return parseUuid(eventId);
}

export function parsePhotoId(photoId: string | undefined): string | null {
  return parseUuid(photoId);
}
