import type { MapEvent } from "../../../lib/api";

export function formatEventLocation(event: Pick<MapEvent, "city" | "lat" | "lng">): string {
  const coordinates = `${event.lat.toFixed(4)}, ${event.lng.toFixed(4)}`;
  return event.city ? `${event.city} (${coordinates})` : coordinates;
}

export function getEventMapHref(eventId: string): string {
  return `/?event=${encodeURIComponent(eventId)}`;
}
