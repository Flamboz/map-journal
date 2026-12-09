import type { MapEvent } from "./api";

export function formatEventPlace(event: Pick<MapEvent, "place" | "city">): string {
  return [event.place, event.city].filter((part) => Boolean(part && part.trim())).join(", ");
}

export type PlaceOption = {
  city: string;
  count: number;
};

export function getPlaceOptions(events: Pick<MapEvent, "city">[]): PlaceOption[] {
  const counts = new Map<string, number>();
  for (const { city } of events) {
    const name = city.trim();
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
}
