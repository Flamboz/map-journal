import type { MapEvent, ReverseGeocodeAddress } from "../../lib/api";
import type { Coordinates, MapBounds } from "./mapViewTypes";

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

export function getDistanceMeters(pointA: Coordinates, pointB: Coordinates): number {
  const latitudeDelta = toRadians(pointB.lat - pointA.lat);
  const longitudeDelta = toRadians(pointB.lng - pointA.lng);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(pointA.lat)) * Math.cos(toRadians(pointB.lat)) * Math.sin(longitudeDelta / 2) ** 2;

  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function groupEventsByDistance(events: MapEvent[], thresholdMeters: number): MapEventGroup[] {
  const groups: MapEventGroup[] = [];

  for (const event of events) {
    const group = groups.find((candidate) => getDistanceMeters(candidate, event) <= thresholdMeters);

    if (group) {
      group.events.push(event);
    } else {
      groups.push({ id: `event-group-${event.id}`, lat: event.lat, lng: event.lng, events: [event] });
    }
  }

  return groups;
}

export function findEventPosition(
  groups: MapEventGroup[],
  eventId: string,
): { groupIndex: number; eventIndex: number } | null {
  for (const [groupIndex, group] of groups.entries()) {
    const eventIndex = group.events.findIndex((event) => event.id === eventId);
    if (eventIndex >= 0) {
      return { groupIndex, eventIndex };
    }
  }

  return null;
}

export function getMarkerLabel(group: MapEventGroup): string {
  if (group.events.length === 1) {
    return group.events[0].name;
  }

  return `${group.events.length} events: ${group.events.map((event) => event.name).join(", ")}`;
}

export function formatShortAddress(address: ReverseGeocodeAddress | null): string | null {
  if (!address) {
    return null;
  }

  const street = address.road ?? address.pedestrian ?? address.footway ?? address.suburb;
  const buildingNumber = address.house_number;
  const city = address.city ?? address.town ?? address.village ?? address.municipality;

  const streetLine = street && buildingNumber ? `${street}, ${buildingNumber}` : street ?? buildingNumber ?? "";
  const parts = [streetLine, city, address.country].filter((part): part is string => Boolean(part));

  return parts.length > 0 ? parts.join(", ") : null;
}

export function isInsideBounds(point: Coordinates, bounds: MapBounds): boolean {
  if (point.lat < bounds.south || point.lat > bounds.north) return false;
  // Leaflet reports longitudes past ±180 once the map is panned around the world; bring them back into range.
  const width = bounds.east - bounds.west;
  if (width >= 360) return true;
  const west = ((((bounds.west + 180) % 360) + 360) % 360) - 180;
  const east = west + width;
  const lng = point.lng < west ? point.lng + 360 : point.lng;
  return lng <= east;
}
