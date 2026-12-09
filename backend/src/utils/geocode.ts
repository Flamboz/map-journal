
export type ReverseGeocodeAddress = {
  road?: string;
  pedestrian?: string;
  footway?: string;
  suburb?: string;
  neighbourhood?: string;
  quarter?: string;
  city_district?: string;
  house_number?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  country?: string;
};

export type PlaceSearchResult = {
  displayName: string;
  lat: number;
  lng: number;
};

type ReverseGeocodeResult = {
  address: ReverseGeocodeAddress | null;
  city: string;
};

type NominatimSearchItem = {
  lat?: string;
  lon?: string;
  display_name?: string;
};

export class GeocoderTimeoutError extends Error {
  constructor() {
    super("Geocoder request timed out.");
    this.name = "GeocoderTimeoutError";
  }
}

export class GeocoderUpstreamError extends Error {
  status: number;

  constructor(status: number) {
    super(`Geocoder request failed with status ${status}.`);
    this.name = "GeocoderUpstreamError";
    this.status = status;
  }
}

const MIN_INTERVAL_MS = 1100; // 1.1s between requests to be safe
const DEFAULT_REQUEST_TIMEOUT_MS = 5000;
let geocoderQueue: Promise<void> = Promise.resolve();

function scheduleGeocoderRequest<T>(request: () => Promise<T>): Promise<T> {
  const result = geocoderQueue.then(request);
  geocoderQueue = result
    .then(
      () => undefined,
      () => undefined,
    )
    .then(() => new Promise<void>((resolve) => setTimeout(resolve, MIN_INTERVAL_MS)));
  return result;
}

function getRequestTimeoutMs(): number {
  const parsedTimeout = Number(process.env.GEOCODER_TIMEOUT_MS);
  return Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : DEFAULT_REQUEST_TIMEOUT_MS;
}

function getRequestHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": process.env.GEOCODER_USER_AGENT ?? "MapJournal/1.0",
  };
  if (process.env.GEOCODER_REFERER) {
    headers.Referer = process.env.GEOCODER_REFERER;
  }
  return headers;
}

function fetchGeocoderJson(url: URL): Promise<unknown> {
  return scheduleGeocoderRequest(async () => {
    const abortController = new AbortController();
    const timeoutHandle = setTimeout(() => abortController.abort(), getRequestTimeoutMs());

    try {
      const response = await fetch(url.toString(), { headers: getRequestHeaders(), signal: abortController.signal });
      if (!response.ok) {
        throw new GeocoderUpstreamError(response.status);
      }

      return (await response.json()) as unknown;
    } catch (error) {
      throw abortController.signal.aborted ? new GeocoderTimeoutError() : error;
    } finally {
      clearTimeout(timeoutHandle);
    }
  });
}

function buildReverseGeocodeUrl(lat: number, lng: number): URL | null {
  if (process.env.GEOCODER_PROVIDER === "locationiq") {
    if (!process.env.GEOCODER_KEY) {
      return null;
    }

    const url = new URL("https://us1.locationiq.com/v1/reverse.php");
    url.searchParams.set("key", process.env.GEOCODER_KEY);
    url.searchParams.set("format", "json");
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lng));
    return url;
  }

  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("accept-language", "en");
  return url;
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function normalizeAddress(address: unknown): ReverseGeocodeAddress | null {
  if (!address || typeof address !== "object") {
    return null;
  }

  const raw = address as Record<string, unknown>;
  const normalizedAddress: ReverseGeocodeAddress = {
    road: readString(raw.road),
    pedestrian: readString(raw.pedestrian),
    footway: readString(raw.footway),
    suburb: readString(raw.suburb),
    neighbourhood: readString(raw.neighbourhood),
    quarter: readString(raw.quarter),
    city_district: readString(raw.city_district),
    house_number: readString(raw.house_number),
    city: readString(raw.city),
    town: readString(raw.town),
    village: readString(raw.village),
    municipality: readString(raw.municipality),
    country: readString(raw.country),
  };

  return Object.values(normalizedAddress).some(Boolean) ? normalizedAddress : null;
}

function extractCity(address: ReverseGeocodeAddress | null, displayName: string | undefined): string {
  const fromAddress =
    address?.city ?? address?.town ?? address?.village ?? address?.municipality ?? address?.suburb ?? address?.country;
  if (fromAddress) {
    return fromAddress;
  }

  return displayName?.split(",").map((part) => part.trim()).find(Boolean) ?? "";
}

/**
 * Street and building number ("Olenivska Street, 9"), as the new-event panel shows addresses. Off the
 * street grid (a park, a mountain) it falls back to the area. Empty rather than a repeat of the city.
 */
function extractPlace(address: ReverseGeocodeAddress | null, city: string): string {
  const street = (address?.road ?? address?.pedestrian ?? address?.footway)?.trim();
  if (street) {
    const buildingNumber = address?.house_number?.trim();
    return buildingNumber ? `${street}, ${buildingNumber}` : street;
  }

  const area = [address?.suburb, address?.neighbourhood, address?.quarter, address?.city_district]
    .map((part) => part?.trim() ?? "")
    .find(Boolean);
  return area && area !== city ? area : "";
}

async function reverseGeocode(lat: number, lng: number): Promise<ReverseGeocodeResult> {
  const url = buildReverseGeocodeUrl(lat, lng);
  if (!url) {
    return { address: null, city: "" };
  }

  const json = await fetchGeocoderJson(url);
  const body = json && typeof json === "object" ? (json as { address?: unknown; display_name?: unknown }) : {};
  const address = normalizeAddress(body.address);
  return { address, city: extractCity(address, readString(body.display_name)) };
}

export type EventLocationNames = {
  city: string;
  place: string;
};

/** City and place name for a pin, or null when the geocoder could not be reached. */
export async function reverseGeocodeLocation(lat: number, lng: number): Promise<EventLocationNames | null> {
  try {
    const { address, city } = await reverseGeocode(lat, lng);
    return { city, place: extractPlace(address, city) };
  } catch {
    return null;
  }
}

export async function reverseGeocodeAddress(lat: number, lng: number): Promise<ReverseGeocodeAddress | null> {
  return (await reverseGeocode(lat, lng)).address;
}

export async function searchPlaces(query: string, near: { lat: number; lng: number } | null): Promise<PlaceSearchResult[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "8");
  url.searchParams.set("addressdetails", "0");
  if (near) {
    url.searchParams.set("lat", String(near.lat));
    url.searchParams.set("lon", String(near.lng));
  }

  const json = await fetchGeocoderJson(url);
  const items: NominatimSearchItem[] = Array.isArray(json) ? json : [];

  return items.flatMap((item) => {
    const lat = item.lat ? Number(item.lat) : Number.NaN;
    const lng = item.lon ? Number(item.lon) : Number.NaN;
    const displayName = item.display_name?.trim() ?? "";
    return Number.isFinite(lat) && Number.isFinite(lng) && displayName ? [{ displayName, lat, lng }] : [];
  });
}
