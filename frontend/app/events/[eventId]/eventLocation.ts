import type { MapEvent } from "../../../lib/api";

/** The place name people recognise; coordinates only when the event has no city. */
export function formatEventLocation(event: Pick<MapEvent, "city" | "lat" | "lng">): string {
  return event.city || `${event.lat.toFixed(4)}, ${event.lng.toFixed(4)}`;
}

export function getEventMapHref(eventId: string): string {
  return `/?event=${encodeURIComponent(eventId)}`;
}
