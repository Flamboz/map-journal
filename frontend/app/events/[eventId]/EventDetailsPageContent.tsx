import Link from "next/link";
import { redirect } from "next/navigation";
import { fetchEventById } from "../../../lib/api";
import { isApiErrorCode, isUnauthorizedError } from "../../../lib/api/errors";
import EventDetailsClient from "./EventDetailsClient";
import EventDetailsMediaFallback from "./EventDetailsMediaFallback";

type EventDetailsPageContentProps = {
  eventId: string;
  authToken: string;
};

function buildSamePinNavigation(eventId: string, samePinEventIds: string[]) {
  const currentPinEventIndex = samePinEventIds.indexOf(eventId);
  const hasPinNavigation = samePinEventIds.length > 1 && currentPinEventIndex >= 0;

  if (!hasPinNavigation) {
    return null;
  }

  return {
    currentPinEventIndex,
    previousPinEventId: samePinEventIds[(currentPinEventIndex - 1 + samePinEventIds.length) % samePinEventIds.length],
    nextPinEventId: samePinEventIds[(currentPinEventIndex + 1) % samePinEventIds.length],
    totalEvents: samePinEventIds.length,
  };
}

export default async function EventDetailsPageContent({
  eventId,
  authToken,
}: EventDetailsPageContentProps) {
  let event;
  try {
    event = await fetchEventById(eventId, authToken);
  } catch (error) {
    if (isApiErrorCode(error, "EVENT_NOT_FOUND")) {
      redirect("/?error=event-not-found");
    }

    if (isUnauthorizedError(error)) {
      redirect(`/auth/signin?callbackUrl=${encodeURIComponent(`/events/${eventId}`)}`);
    }

    throw error;
  }

  const samePinNavigation = buildSamePinNavigation(event.id, event.samePinEventIds ?? [event.id]);

  const pinNavigation = samePinNavigation && (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href={`/events/${samePinNavigation.previousPinEventId}`}
        className="inline-flex rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        Previous event at this pin
      </Link>
      <p className="text-sm text-gray-600">
        Event {samePinNavigation.currentPinEventIndex + 1} of {samePinNavigation.totalEvents} at this pin
      </p>
      <Link
        href={`/events/${samePinNavigation.nextPinEventId}`}
        className="inline-flex rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        Next event at this pin
      </Link>
    </div>
  );

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6">
      <EventDetailsClient
        initialEvent={event}
        pinNavigation={pinNavigation}
        mediaPlaceholder={<EventDetailsMediaFallback photos={event.photos} />}
      />
    </main>
  );
}
