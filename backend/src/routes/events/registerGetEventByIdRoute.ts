import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { sendFailure, sendInvalidEvent, sendServerError } from "../../utils/httpErrors";
import { EventParams, parseEventId } from "./shared";
import { getEventByIdForUser } from "../../services/eventService";
import { requireAuthenticatedUserId } from "../../auth/requestAuth";

export function registerGetEventByIdRoute(fastify: FastifyInstance) {
  fastify.get(
    "/events/:eventId",
    async (request: FastifyRequest<{ Params: EventParams }>, reply: FastifyReply) => {
      const userId = requireAuthenticatedUserId(request, reply);
      if (!userId) {
        return;
      }

      const eventId = parseEventId(request.params.eventId);
      if (!eventId) {
        return sendInvalidEvent(reply);
      }

      try {
        const result = await getEventByIdForUser(eventId, userId);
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
