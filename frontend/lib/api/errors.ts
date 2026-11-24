export type ApiErrorCode =
  | "EVENT_LABELS_FETCH_FAILED"
  | "EVENT_VISIT_COMPANIES_FETCH_FAILED"
  | "MAP_POSITION_FETCH_FAILED"
  | "MAP_POSITION_SAVE_FAILED"
  | "PLACE_SEARCH_FAILED"
  | "REVERSE_GEOCODE_FAILED"
  | "SHARE_LOOKUP_FAILED"
  | "EVENTS_FETCH_FAILED"
  | "EVENT_NOT_FOUND"
  | "EVENT_CREATE_FAILED"
  | "EVENT_UPDATE_FAILED"
  | "EVENT_DELETE_FAILED"
  | "EVENT_PHOTOS_UPLOAD_FAILED"
  | "EVENT_PHOTO_NOT_FOUND"
  | "EVENT_PHOTO_DELETE_FAILED";

type ApiClientErrorDetails = {
  status: number;
  serverMessage?: string;
};

export class ApiClientError extends Error {
  code: ApiErrorCode;
  status: number;
  serverMessage: string | null;

  constructor(code: ApiErrorCode, details: ApiClientErrorDetails = { status: 0 }) {
    super(details.serverMessage ?? code);
    this.name = "ApiClientError";
    this.code = code;
    this.status = details.status;
    this.serverMessage = details.serverMessage ?? null;
  }
}

export function createApiClientError(code: ApiErrorCode, details?: ApiClientErrorDetails): ApiClientError {
  return new ApiClientError(code, details);
}

export function isApiErrorCode(error: unknown, code: ApiErrorCode): boolean {
  return error instanceof ApiClientError && error.code === code;
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiClientError && error.status === 401;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError && error.serverMessage && error.status >= 400 && error.status < 500) {
    return error.serverMessage;
  }

  return fallback;
}

export function toApiClientError(status: number, body: unknown, fallbackCode: ApiErrorCode): ApiClientError {
  const errorBody = body && typeof body === "object" ? (body as { error?: unknown; message?: unknown }) : {};
  const serverCode = typeof errorBody.error === "string" ? errorBody.error : null;
  const serverMessage = typeof errorBody.message === "string" ? errorBody.message : undefined;

  if (serverCode === "EVENT_NOT_FOUND" || serverCode === "INVALID_EVENT") {
    return new ApiClientError("EVENT_NOT_FOUND", { status, serverMessage });
  }

  if (serverCode === "PHOTO_NOT_FOUND") {
    return new ApiClientError("EVENT_PHOTO_NOT_FOUND", { status, serverMessage });
  }

  return new ApiClientError(fallbackCode, { status, serverMessage });
}
