import type { MapEvent, MapEventPhoto } from "../lib/api";

export function makeMapEvent(overrides: Partial<MapEvent> = {}): MapEvent {
  return {
    id: "550e8400-e29b-41d4-a716-446655440001",
    name: "River Walk",
    startDate: "2026-03-01",
    endDate: null,
    description: "",
    rating: null,
    labels: [],
    visitCompany: "",
    place: "",
    city: "",
    lat: 50.45,
    lng: 30.52,
    createdAt: "2026-03-01T10:00:00.000Z",
    photos: [],
    accessLevel: "owner",
    visibility: "private",
    ownerEmail: "owner@example.com",
    sharedWithEmails: [],
    ...overrides,
  };
}

export function makePhoto(id: string, overrides: Partial<MapEventPhoto> = {}): MapEventPhoto {
  return {
    id,
    path: `${id}.jpg`,
    url: `/uploads/${id}.jpg`,
    displayUrl: `/uploads/${id}.display.webp`,
    thumbUrl: `/uploads/${id}.thumb.webp`,
    createdAt: "2026-03-01T10:00:00.000Z",
    ...overrides,
  };
}
