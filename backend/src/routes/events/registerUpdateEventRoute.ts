import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { sendFailure, sendInvalidEvent, sendServerError } from "../../utils/httpErrors";
import { EventParams, parseEventId, UpdateEventBody } from "./shared";
import { updateEventForUser } from "../../services/eventService";
import { updateEventSchema } from "../schemas/eventSchemas";
import { requireAuthenticatedUserId } from "../../auth/requestAuth";

export function registerUpdateEventRoute(fastify: FastifyInstance) {
  fastify.patch(
    "/events/:eventId",
    { schema: updateEventSchema },
    async (
      request: FastifyRequest<{ Params: EventParams; Body: UpdateEventBody }>,
      reply: FastifyReply,
    ) => {
      const userId = requireAuthenticatedUserId(request, reply);
      if (!userId) {
        return;
      }

      const body = request.body ?? {};

      const eventId = parseEventId(request.params.eventId);
      if (!eventId) {
        return sendInvalidEvent(reply);
      }

      try {
        const result = await updateEventForUser({ ...body, userId, eventId });
        if (!result.ok) {
          return sendFailure(reply, result.error);
        }

        return reply.status(200).send({ event: result.value });
      } catch (error) {
        return sendServerError(request, reply, error);
      }
    },
  );
}
