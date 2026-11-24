import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { sendServerError } from "../../utils/httpErrors";
import { requireAuthenticatedUserId } from "../../auth/requestAuth";
import { getMapPositionForUser } from "../../services/mapPositionService";

export function registerMapPositionRoute(fastify: FastifyInstance) {
  fastify.get("/map-position", async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = requireAuthenticatedUserId(request, reply);
    if (!userId) {
      return;
    }

    try {
      return reply.status(200).send({ lastMapPosition: await getMapPositionForUser(userId) });
    } catch (error) {
      return sendServerError(request, reply, error);
    }
  });
}
