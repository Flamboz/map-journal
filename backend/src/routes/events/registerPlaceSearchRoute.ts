import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { sendError, sendServerError } from "../../utils/httpErrors";
import { reverseGeocodeAddress, scheduleGeocoderRequest } from "../../utils/geocode";
import { requireAuthenticatedUser } from "../../auth/requestAuth";
import { isValidLatitude, isValidLongitude } from "../../utils/validators";

const PLACE_QUERY_MAX_LENGTH = 200;

type PlaceSearchQuerystring = {
  q?: string;
  lat?: string;
  lng?: string;
};

type NominatimSearchItem = {
  lat?: string;
  lon?: string;
  display_name?: string;
};

export function registerPlaceSearchRoute(fastify: FastifyInstance) {
  fastify.get(
    "/reverse-geocode",
    async (request: FastifyRequest<{ Querystring: Pick<PlaceSearchQuerystring, "lat" | "lng"> }>, reply: FastifyReply) => {
      if (!requireAuthenticatedUser(request, reply)) {
        return;
      }

      const latitude = request.query.lat ? Number(request.query.lat) : Number.NaN;
      const longitude = request.query.lng ? Number(request.query.lng) : Number.NaN;

      if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
        return sendError(reply, 400, "INVALID_COORDINATES", "Valid lat and lng coordinates are required.");
      }

      try {
        const address = await reverseGeocodeAddress(latitude, longitude);
        return reply.status(200).send({ address });
      } catch (error) {
        return sendServerError(request, reply, error);
      }
    },
  );

  fastify.get(
    "/place-search",
    async (request: FastifyRequest<{ Querystring: PlaceSearchQuerystring }>, reply: FastifyReply) => {
      if (!requireAuthenticatedUser(request, reply)) {
        return;
      }

      const query = request.query.q?.trim();
      if (!query || query.length > PLACE_QUERY_MAX_LENGTH) {
        return sendError(reply, 400, "INVALID_QUERY", `A query of 1 to ${PLACE_QUERY_MAX_LENGTH} characters is required.`);
      }

      const latitude = request.query.lat ? Number(request.query.lat) : null;
      const longitude = request.query.lng ? Number(request.query.lng) : null;
      const hasLatitude = latitude !== null && isValidLatitude(latitude);
      const hasLongitude = longitude !== null && isValidLongitude(longitude);

      const abortController = new AbortController();
      const timeoutHandle = setTimeout(() => abortController.abort(), 5000);

      try {
        const requestUrl = new URL("https://nominatim.openstreetmap.org/search");
        requestUrl.searchParams.set("format", "jsonv2");
        requestUrl.searchParams.set("q", query);
        requestUrl.searchParams.set("limit", "8");
        requestUrl.searchParams.set("addressdetails", "0");

        if (hasLatitude && hasLongitude) {
          requestUrl.searchParams.set("lat", String(latitude));
          requestUrl.searchParams.set("lon", String(longitude));
        }

        const upstreamResponse = await scheduleGeocoderRequest(() =>
          fetch(requestUrl.toString(), {
            signal: abortController.signal,
            headers: {
              Accept: "application/json",
              "User-Agent": "MapJournal/1.0",
            },
          }),
        );

        if (!upstreamResponse.ok) {
          request.log.error({ status: upstreamResponse.status }, "Place search upstream failed");
          return reply
            .status(502)
            .send({ error: "PLACE_SEARCH_UPSTREAM_ERROR", message: "Unable to search places right now." });
        }

        const payload = (await upstreamResponse.json()) as NominatimSearchItem[];
        const places = payload
          .map((item) => {
            const itemLatitude = item.lat ? Number(item.lat) : Number.NaN;
            const itemLongitude = item.lon ? Number(item.lon) : Number.NaN;
            const displayName = item.display_name?.trim() ?? "";

            if (!Number.isFinite(itemLatitude) || !Number.isFinite(itemLongitude) || !displayName) {
              return null;
            }

            return {
              displayName,
              lat: itemLatitude,
              lng: itemLongitude,
            };
          })
          .filter((item): item is { displayName: string; lat: number; lng: number } => item !== null);

        return reply.status(200).send({ places });
      } catch (error) {
        if (abortController.signal.aborted) {
          return sendError(reply, 504, "PLACE_SEARCH_TIMEOUT", "Place search timed out. Please try again.");
        }

        return sendServerError(request, reply, error);
      } finally {
        clearTimeout(timeoutHandle);
      }
    },
  );
}
