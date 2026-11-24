import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { sendFailure, sendServerError } from "../../utils/httpErrors";
import { requireAuthenticatedUserId } from "../../auth/requestAuth";
import type { MapPosition } from "../../db/queries/mapPositionQueries";
import { getMapPositionForUser, saveMapPositionForUser } from "../../services/mapPositionService";
import { saveMapPositionSchema } from "../schemas/mapPositionSchemas";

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

  fastify.put(
    "/map-position",
    { schema: saveMapPositionSchema },
    async (request: FastifyRequest<{ Body: MapPosition }>, reply: FastifyReply) => {
      const userId = requireAuthenticatedUserId(request, reply);
      if (!userId) {
        return;
      }

      try {
        const result = await saveMapPositionForUser(userId, request.body);
        if (!result.ok) {
          return sendFailure(reply, result.error);
        }

        return reply.status(200).send({ lastMapPosition: result.value });
      } catch (error) {
        return sendServerError(request, reply, error);
      }
    },
  );
}
