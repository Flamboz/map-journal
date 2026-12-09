import type * as z from "zod";
import { API_URL, resolveApiUrl } from "../apiUrl";
import { type ApiErrorCode, createApiClientError, toApiClientError } from "./errors";
import type { MapEvent, MapEventPhoto } from "./schemas";

type ApiQueryValue = string | number | null | undefined;
type ApiQuery = Record<string, ApiQueryValue | ApiQueryValue[]>;

type RequestOptions<TSchema extends z.ZodType> = {
  path: string;
  errorCode: ApiErrorCode;
  schema: TSchema;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  authToken?: string;
  query?: ApiQuery;
  jsonBody?: unknown;
  cache?: RequestCache;
};

export function buildApiUrl(pathname: string, query?: ApiQuery): string {
  const url = new URL(`${API_URL}${pathname.startsWith("/") ? "" : "/"}${pathname}`);

  for (const [key, value] of Object.entries(query ?? {})) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined && item !== null && item !== "") {
        url.searchParams.append(key, String(item));
      }
    }
  }

  return url.toString();
}

export function buildAuthHeaders(authToken: string | undefined): Record<string, string> {
  return authToken ? { Authorization: `Bearer ${authToken}` } : {};
}

export async function requestJson<TSchema extends z.ZodType>(options: RequestOptions<TSchema>): Promise<z.output<TSchema>> {
  const hasBody = options.jsonBody !== undefined;
  let response: Response;

  try {
    response = await fetch(buildApiUrl(options.path, options.query), {
      method: options.method ?? "GET",
      cache: options.cache,
      headers: {
        ...buildAuthHeaders(options.authToken),
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
      },
      body: hasBody ? JSON.stringify(options.jsonBody) : undefined,
    });
  } catch {
    throw createApiClientError(options.errorCode);
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw toApiClientError(response.status, body, options.errorCode);
  }

  const parsed = options.schema.safeParse(body);
  if (!parsed.success) {
    throw createApiClientError(options.errorCode, { status: response.status });
  }

  return parsed.data;
}

export function resolvePhotoUrls(photos: MapEventPhoto[]): MapEventPhoto[] {
  return photos.map((photo) => ({
    ...photo,
    url: resolveApiUrl(photo.url),
    displayUrl: resolveApiUrl(photo.displayUrl),
    thumbUrl: resolveApiUrl(photo.thumbUrl),
  }));
}

export function resolveEventPhotoUrls(event: MapEvent): MapEvent {
  return { ...event, photos: resolvePhotoUrls(event.photos) };
}
