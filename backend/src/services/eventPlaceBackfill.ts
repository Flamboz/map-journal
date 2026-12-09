import type { FastifyBaseLogger } from "fastify";
import { selectEventsMissingPlace, updateEventPlaceIfUnmoved } from "../db/queries/eventQueries";
import { reverseGeocodeLocation } from "../utils/geocode";

/**
 * Runs in the server because the database lives in its memory. Failed lookups
 * keep a NULL place and are retried on the next start.
 */
export async function backfillEventPlaces(log: FastifyBaseLogger): Promise<void> {
  const events = await selectEventsMissingPlace();
  if (events.length === 0) {
    return;
  }

  log.info({ count: events.length }, "Looking up place names for existing events");
  let updatedCount = 0;

  for (const event of events) {
    const names = await reverseGeocodeLocation(event.lat, event.lng);
    if (!names) {
      continue;
    }

    await updateEventPlaceIfUnmoved(event, names);
    updatedCount += 1;
  }

  log.info({ updated: updatedCount, skipped: events.length - updatedCount }, "Finished looking up place names");
}
