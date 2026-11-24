import type { MapEvent, ReverseGeocodeAddress } from "../../lib/api";
import type { Coordinates } from "./mapViewTypes";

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
