import * as z from "zod";

export const lastMapPositionSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  zoom: z.number(),
});

export const placeSearchResultSchema = z.object({
  displayName: z.string(),
  lat: z.number(),
  lng: z.number(),
});

export const reverseGeocodeAddressSchema = z.object({
  road: z.string().optional(),
  pedestrian: z.string().optional(),
  footway: z.string().optional(),
  suburb: z.string().optional(),
  house_number: z.string().optional(),
  city: z.string().optional(),
  town: z.string().optional(),
  village: z.string().optional(),
  municipality: z.string().optional(),
  country: z.string().optional(),
});

export const eventVisibilitySchema = z.enum(["private", "share_with"]);
export const eventAccessLevelSchema = z.enum(["owner", "shared"]);

export const eventPhotoSchema = z.object({
  id: z.string(),
  path: z.string(),
  url: z.string(),
  /** Resized for carousels and viewers; the original for videos and photos without a copy. */
  displayUrl: z.string(),
  /** Resized for lists and grids; the original for videos and photos without a copy. */
  thumbUrl: z.string(),
  createdAt: z.string(),
});

export const mapEventSchema = z.object({
  id: z.string(),
  name: z.string(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  description: z.string(),
  rating: z.number().nullable(),
  labels: z.array(z.string()),
  visitCompany: z.string(),
  /** Neighbourhood or street within the city; "" when unknown. */
  place: z.string(),
  city: z.string(),
  lat: z.number(),
  lng: z.number(),
  createdAt: z.string(),
  photos: z.array(eventPhotoSchema),
  accessLevel: eventAccessLevelSchema,
  visibility: eventVisibilitySchema,
  ownerEmail: z.string(),
  sharedWithEmails: z.array(z.string()),
  samePinEventIds: z.array(z.string()).optional(),
});

export type LastMapPosition = z.infer<typeof lastMapPositionSchema>;
export type PlaceSearchResult = z.infer<typeof placeSearchResultSchema>;
export type ReverseGeocodeAddress = z.infer<typeof reverseGeocodeAddressSchema>;
export type EventVisibility = z.infer<typeof eventVisibilitySchema>;
export type EventAccessLevel = z.infer<typeof eventAccessLevelSchema>;
export type MapEventPhoto = z.infer<typeof eventPhotoSchema>;
export type MapEvent = z.infer<typeof mapEventSchema>;

export type CreateEventInput = {
  name: string;
  startDate: string;
  endDate?: string;
  description?: string;
  rating?: number;
  labels?: string[];
  visitCompany?: string;
  lat: number;
  lng: number;
  visibility: EventVisibility;
  sharedWithEmails: string[];
};

export type UpdateEventInput = {
  eventId: string;
  name: string;
  startDate: string;
  endDate?: string;
  description?: string;
  rating?: number | null;
  labels?: string[];
  visitCompany?: string;
  visibility: EventVisibility;
  sharedWithEmails: string[];
  photoIdsToDelete?: string[];
  previewPhotoId?: string;
  lat?: number;
  lng?: number;
};
