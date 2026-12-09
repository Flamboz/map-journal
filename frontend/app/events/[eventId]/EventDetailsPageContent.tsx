import Link from "next/link";
import { redirect } from "next/navigation";
import { fetchEventById } from "../../../lib/api";
import { ButtonVariant, buttonClassName } from "../../components/Button";
import { ChevronLeftIcon, ChevronRightIcon } from "../../components/icons";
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

  // One line on every screen: arrow buttons at the ends, the position in the middle.
  const pinNavigation = samePinNavigation && (
    <nav aria-label="Events at this pin" className="flex items-center justify-between gap-3">
      <Link
        href={`/events/${samePinNavigation.previousPinEventId}`}
        aria-label="Previous event at this pin"
        className={buttonClassName({ variant: ButtonVariant.Secondary, className: "shrink-0" })}
      >
        <ChevronLeftIcon className="h-4 w-4" />
        <span className="hidden sm:inline">Previous</span>
      </Link>
      <p className="text-center text-sm text-slate-500">
        Event {samePinNavigation.currentPinEventIndex + 1} of {samePinNavigation.totalEvents} at this pin
      </p>
      <Link
        href={`/events/${samePinNavigation.nextPinEventId}`}
        aria-label="Next event at this pin"
        className={buttonClassName({ variant: ButtonVariant.Secondary, className: "shrink-0" })}
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRightIcon className="h-4 w-4" />
      </Link>
    </nav>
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
