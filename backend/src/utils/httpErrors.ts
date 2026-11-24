import { FastifyReply, FastifyRequest } from "fastify";

export type ApiErrorPayload = {
  error: string;
  message: string;
};

export function sendError(reply: FastifyReply, statusCode: number, error: string, message: string) {
  return reply.status(statusCode).send({ error, message } satisfies ApiErrorPayload);
}

export function sendServerError(request: FastifyRequest, reply: FastifyReply, error: unknown) {
  request.log.error(error);
  return sendError(reply, 500, "SERVER_ERROR", "Internal server error");
}

export function sendInvalidEvent(reply: FastifyReply) {
  return sendError(reply, 400, "INVALID_EVENT", "A valid eventId is required.");
}

export function sendInvalidPhoto(reply: FastifyReply) {
  return sendError(reply, 400, "INVALID_PHOTO", "A valid photoId is required.");
}

export function sendEventNotFound(reply: FastifyReply) {
  return sendError(reply, 404, "EVENT_NOT_FOUND", "Event not found.");
}

export function sendForbidden(reply: FastifyReply, message = "Cannot access this resource.") {
  return sendError(reply, 403, "FORBIDDEN", message);
}

export function sendUnauthorized(reply: FastifyReply) {
  return sendError(reply, 401, "UNAUTHORIZED", "Authentication is required.");
}

const UPLOAD_LIMIT_ERROR_CODES = new Set(["FST_REQ_FILE_TOO_LARGE", "FST_FILES_LIMIT", "FST_PARTS_LIMIT"]);

export function sendUploadError(request: FastifyRequest, reply: FastifyReply, error: unknown) {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  if (UPLOAD_LIMIT_ERROR_CODES.has(code)) {
    return sendError(reply, 413, "FILE_TOO_LARGE", "Each attachment must be 25 MB or smaller, with at most 20 per upload.");
  }

  return sendServerError(request, reply, error);
}
