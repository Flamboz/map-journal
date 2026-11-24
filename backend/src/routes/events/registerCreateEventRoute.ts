import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { sendFailure, sendServerError } from "../../utils/httpErrors";
import { CreateEventBody } from "./shared";
import { createEventForUser } from "../../services/eventService";
import { requireAuthenticatedUserId } from "../../auth/requestAuth";
import { createEventSchema } from "../schemas/eventSchemas";

export function registerCreateEventRoute(fastify: FastifyInstance) {
  fastify.post(
    "/events",
    { schema: createEventSchema },
    async (request: FastifyRequest<{ Body: CreateEventBody }>, reply: FastifyReply) => {
      const userId = requireAuthenticatedUserId(request, reply);
      if (!userId) {
        return;
      }

      try {
        const result = await createEventForUser({ ...request.body, userId });
        if (!result.ok) {
          return sendFailure(reply, result.error);
        }

        return reply.status(201).send({ event: result.value });
      } catch (error) {
        return sendServerError(request, reply, error);
      }
    },
  );
}
