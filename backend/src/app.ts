import Fastify, { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import { assertAuthTokenSecretConfigured, verifyAuthToken } from "./auth/token";
import authRoutes from "./routes/auth";
import eventsRoutes from "./routes/events";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_FILES } from "./services/eventModel";
import { getUploadsRoot } from "./utils/fileCleanup";
import { sendError, sendServerError } from "./utils/httpErrors";
import { isValidUploadSignature } from "./utils/uploadUrls";

export async function buildApp(): Promise<FastifyInstance> {
  assertAuthTokenSecretConfigured();

  const app = Fastify({ logger: true, ajv: { customOptions: { coerceTypes: false } } });
  app.decorateRequest("authUser", null);

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error.validation) {
      return sendError(reply, 400, "INVALID_REQUEST", error.message);
    }

    if (error.statusCode !== undefined && error.statusCode < 500) {
      return sendError(reply, error.statusCode, error.code ?? "BAD_REQUEST", error.message);
    }

    return sendServerError(request, reply, error);
  });

  app.addHook("onRequest", async (request: FastifyRequest, reply: FastifyReply) => {
    reply.header("Access-Control-Allow-Origin", "*");
    reply.header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    reply.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (request.method === "OPTIONS") {
      return reply.code(204).send();
    }

    const authHeader = request.headers.authorization;
    if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
      request.authUser = verifyAuthToken(authHeader.slice("Bearer ".length).trim());
      return;
    }

    request.authUser = null;
  });

  await app.register(multipart, { limits: { fileSize: MAX_UPLOAD_BYTES, files: MAX_UPLOAD_FILES } });
  await app.register(fastifyStatic, {
    root: getUploadsRoot(),
    serve: false,
  });

  app.get(
    "/uploads/*",
    async (request: FastifyRequest<{ Params: { "*": string }; Querystring: { exp?: string; sig?: string } }>, reply) => {
      const relativePath = request.params["*"];
      if (!isValidUploadSignature(relativePath, request.query.exp, request.query.sig)) {
        return sendError(reply, 404, "NOT_FOUND", "File not found.");
      }

      reply.header("X-Content-Type-Options", "nosniff");
      reply.header("Content-Security-Policy", "default-src 'none'; sandbox");
      reply.header("Cache-Control", "private, max-age=3600");
      return reply.sendFile(relativePath);
    },
  );

  await app.register(authRoutes, { prefix: "/auth" });
  await app.register(eventsRoutes);

  return app;
}
