import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { sendError, sendServerError } from "../../utils/httpErrors";
import {
  GeocoderTimeoutError,
  GeocoderUpstreamError,
  reverseGeocodeAddress,
  searchPlaces,
} from "../../utils/geocode";
import { requireAuthenticatedUser } from "../../auth/requestAuth";
import { isValidLatitude, isValidLongitude } from "../../utils/validators";

const PLACE_QUERY_MAX_LENGTH = 200;

type CoordinatesQuerystring = {
  lat?: string;
  lng?: string;
};

type PlaceSearchQuerystring = CoordinatesQuerystring & {
  q?: string;
};

function parseCoordinates(query: CoordinatesQuerystring): { lat: number; lng: number } | null {
  const lat = query.lat ? Number(query.lat) : Number.NaN;
  const lng = query.lng ? Number(query.lng) : Number.NaN;
  return isValidLatitude(lat) && isValidLongitude(lng) ? { lat, lng } : null;
}

function sendGeocoderError(request: FastifyRequest, reply: FastifyReply, error: unknown) {
  if (error instanceof GeocoderTimeoutError) {
    return sendError(reply, 504, "GEOCODER_TIMEOUT", "Place lookup timed out. Please try again.");
  }

  if (error instanceof GeocoderUpstreamError) {
    request.log.error({ status: error.status }, "Geocoder upstream failed");
    return sendError(reply, 502, "GEOCODER_UPSTREAM_ERROR", "Unable to look up places right now.");
  }

  return sendServerError(request, reply, error);
}

export function registerPlaceSearchRoute(fastify: FastifyInstance) {
  fastify.get(
    "/reverse-geocode",
    async (request: FastifyRequest<{ Querystring: CoordinatesQuerystring }>, reply: FastifyReply) => {
      if (!requireAuthenticatedUser(request, reply)) {
        return;
      }

      const coordinates = parseCoordinates(request.query);
      if (!coordinates) {
        return sendError(reply, 400, "INVALID_COORDINATES", "Valid lat and lng coordinates are required.");
      }

      try {
        return reply.status(200).send({ address: await reverseGeocodeAddress(coordinates.lat, coordinates.lng) });
      } catch (error) {
        return sendGeocoderError(request, reply, error);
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

      try {
        return reply.status(200).send({ places: await searchPlaces(query, parseCoordinates(request.query)) });
      } catch (error) {
        return sendGeocoderError(request, reply, error);
      }
    },
  );
}
