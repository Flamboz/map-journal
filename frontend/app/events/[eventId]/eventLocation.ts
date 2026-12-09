import type { MapEvent } from "../../../lib/api";
import { formatEventPlace } from "../../../lib/eventPlace";

export function formatEventLocation(event: Pick<MapEvent, "place" | "city" | "lat" | "lng">): string {
  return formatEventPlace(event) || `${event.lat.toFixed(4)}, ${event.lng.toFixed(4)}`;
}

export function getEventMapHref(eventId: string): string {
  return `/?event=${encodeURIComponent(eventId)}`;
}
