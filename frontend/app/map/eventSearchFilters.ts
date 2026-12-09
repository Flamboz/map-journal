import type { EventSearchFilters, MapEvent } from "../../lib/api";

const FILTER_PARAMS: ReadonlyArray<[string, (filters: EventSearchFilters) => string | undefined]> = [
  ["q", (filters) => filters.search],
  ["from", (filters) => filters.dateFrom],
  ["to", (filters) => filters.dateTo],
  ["labels", (filters) => filters.labels?.join(",")],
  ["company", (filters) => filters.visitCompany],
  ["places", (filters) => filters.places?.join(",")],
];

export function countActiveSearchFilters(filters: EventSearchFilters): number {
  return (
    (filters.search ? 1 : 0) +
    (filters.dateFrom || filters.dateTo ? 1 : 0) +
    (filters.labels?.length ?? 0) +
    (filters.visitCompany ? 1 : 0) +
    (filters.places?.length ?? 0)
  );
}

export function hasActiveSearchFilters(filters: EventSearchFilters): boolean {
  return countActiveSearchFilters(filters) > 0;
}

export function upsertEvent(events: MapEvent[], savedEvent: MapEvent): MapEvent[] {
  return events.some((event) => event.id === savedEvent.id)
    ? events.map((event) => (event.id === savedEvent.id ? savedEvent : event))
    : [savedEvent, ...events];
}

export function readSearchFiltersFromUrl(searchParams: URLSearchParams): EventSearchFilters {
  const labels = searchParams.get("labels")?.split(",").filter(Boolean) ?? [];
  const places = searchParams.get("places")?.split(",").filter(Boolean) ?? [];

  return {
    search: searchParams.get("q") || undefined,
    dateFrom: searchParams.get("from") || undefined,
    dateTo: searchParams.get("to") || undefined,
    labels: labels.length > 0 ? labels : undefined,
    visitCompany: searchParams.get("company") || undefined,
    places: places.length > 0 ? places : undefined,
  };
}

export function writeSearchFiltersToUrl(searchParams: URLSearchParams, filters: EventSearchFilters | null) {
  for (const [name, readValue] of FILTER_PARAMS) {
    const value = filters ? readValue(filters) : undefined;
    if (value) {
      searchParams.set(name, value);
    } else {
      searchParams.delete(name);
    }
  }
}

export type EventFilterValues = {
  search: string;
  dateFrom: string;
  dateTo: string;
  labels: string[];
  visitCompany: string;
  places: string[];
};

export function toFilterValues(filters: EventSearchFilters): EventFilterValues {
  return {
    search: filters.search ?? "",
    dateFrom: filters.dateFrom ?? "",
    dateTo: filters.dateTo ?? "",
    labels: filters.labels ?? [],
    visitCompany: filters.visitCompany ?? "",
    places: filters.places ?? [],
  };
}

export function toSearchFilters(values: EventFilterValues): EventSearchFilters {
  return {
    search: values.search.trim() || undefined,
    dateFrom: values.dateFrom || undefined,
    dateTo: values.dateTo || undefined,
    labels: values.labels.length > 0 ? values.labels : undefined,
    visitCompany: values.visitCompany || undefined,
    places: values.places.length > 0 ? values.places : undefined,
  };
}
