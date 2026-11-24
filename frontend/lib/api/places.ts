import * as z from "zod";
import { requestJson } from "./request";
import { type PlaceSearchResult, placeSearchResultSchema, type ReverseGeocodeAddress, reverseGeocodeAddressSchema } from "./schemas";

export async function searchPlaces(
  authToken: string,
  query: string,
  near?: { lat: number; lng: number },
): Promise<PlaceSearchResult[]> {
  const data = await requestJson({
    path: "/place-search",
    authToken,
    query: { q: query.trim(), lat: near?.lat, lng: near?.lng },
    errorCode: "PLACE_SEARCH_FAILED",
    schema: z.object({ places: z.array(placeSearchResultSchema) }),
  });
  return data.places;
}

export async function fetchReverseGeocodeAddress(
  authToken: string,
  lat: number,
  lng: number,
): Promise<ReverseGeocodeAddress | null> {
  const data = await requestJson({
    path: "/reverse-geocode",
    authToken,
    query: { lat, lng },
    errorCode: "REVERSE_GEOCODE_FAILED",
    schema: z.object({ address: reverseGeocodeAddressSchema.nullable() }),
  });
  return data.address;
}
