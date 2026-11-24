import * as z from "zod";
import type { MapEvent } from "./api";
import type { ReverseGeocodeAddress } from "./mapViewTypes";

export const EVENT_NAME_MAX_LENGTH = 200;
export const EVENT_DESCRIPTION_MAX_LENGTH = 5000;

const uploadedPhotoSchema = z.custom<File>(
  (value) => typeof File !== "undefined" && value instanceof File,
  { message: "Expected an uploaded file." },
);

export function formatShortAddress(address?: ReverseGeocodeAddress): string | null {
  if (!address) {
    return null;
  }

  const street = address.road ?? address.pedestrian ?? address.footway ?? address.suburb;
  const buildingNumber = address.house_number;
  const city = address.city ?? address.town ?? address.village ?? address.municipality;
  const country = address.country;

  const streetLine = street && buildingNumber ? `${street}, ${buildingNumber}` : street ?? buildingNumber ?? "";
  const parts = [streetLine, city, country].filter((part): part is string => Boolean(part));

  return parts.length > 0 ? parts.join(", ") : null;
}

export const eventDraftValidationSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required.")
      .max(EVENT_NAME_MAX_LENGTH, `Name must be at most ${EVENT_NAME_MAX_LENGTH} characters.`),
    startDate: z.string().min(1, "Date or date range is required."),
    endDate: z.string(),
    description: z
      .string()
      .max(EVENT_DESCRIPTION_MAX_LENGTH, `Description must be at most ${EVENT_DESCRIPTION_MAX_LENGTH} characters.`),
    rating: z.number().int().min(1).max(10).nullable(),
    labels: z.array(z.string()),
    visitCompany: z.string(),
    photos: z.array(uploadedPhotoSchema),
    visibility: z.enum(["private", "share_with"]),
    sharedWithEmails: z.array(z.string()),
  })
  .refine((values) => !values.endDate || values.endDate >= values.startDate, {
    path: ["endDate"],
    message: "End date cannot be before start date.",
  })
  .refine((values) => values.visibility === "private" || values.sharedWithEmails.length > 0, {
    path: ["sharedWithEmails"],
    message: "Add at least one existing email when sharing an event.",
  });

export type MapEventGroup = {
  id: string;
  lat: number;
  lng: number;
  events: MapEvent[];
};

const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

export function getDistanceMeters(
  pointA: { lat: number; lng: number },
  pointB: { lat: number; lng: number },
): number {
  const latitudeDelta = toRadians(pointB.lat - pointA.lat);
  const longitudeDelta = toRadians(pointB.lng - pointA.lng);
  const latA = toRadians(pointA.lat);
  const latB = toRadians(pointB.lat);

  const a =
    Math.sin(latitudeDelta / 2) * Math.sin(latitudeDelta / 2) +
    Math.cos(latA) * Math.cos(latB) * Math.sin(longitudeDelta / 2) * Math.sin(longitudeDelta / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}

export function groupEventsByDistance(events: MapEvent[], thresholdMeters: number): MapEventGroup[] {
  const groups: MapEventGroup[] = [];

  for (const event of events) {
    const eventPoint = { lat: event.lat, lng: event.lng };
    const group = groups.find((candidateGroup) =>
      candidateGroup.events.some((groupEvent) => {
        const groupPoint = { lat: groupEvent.lat, lng: groupEvent.lng };
        return getDistanceMeters(eventPoint, groupPoint) <= thresholdMeters;
      }),
    );

    if (!group) {
      groups.push({
        id: `event-group-${event.id}`,
        lat: event.lat,
        lng: event.lng,
        events: [event],
      });
      continue;
    }

    group.events.push(event);
    const total = group.events.length;
    group.lat = group.events.reduce((sum, current) => sum + current.lat, 0) / total;
    group.lng = group.events.reduce((sum, current) => sum + current.lng, 0) / total;
  }

  return groups;
}

export function formatEventDateRange(startDate?: string | null, endDate?: string | null): string {
  if (!startDate) {
    return "";
  }

  const formattedStartDate = formatIsoDateToDayMonthYear(startDate);

  if (endDate) {
    const formattedEndDate = formatIsoDateToDayMonthYear(endDate);
    return `${formattedStartDate} – ${formattedEndDate}`;
  }

  return formattedStartDate;
}

function formatIsoDateToDayMonthYear(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");

  if (!year || !month || !day) {
    return isoDate;
  }

  return `${day}/${month}/${year}`;
}
