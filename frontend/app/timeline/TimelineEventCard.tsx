import { EventSummaryCard } from "../components/EventSummaryCard";
import type { MapEvent } from "../../lib/api";

type TimelineEventCardProps = {
  event: MapEvent;
};

function buildEventLabelData(event: MapEvent): string {
  return (event.labels ?? []).join("|");
}

export function TimelineEventCard({ event }: TimelineEventCardProps) {
  return (
    <article
      className="relative flex items-start gap-6"
      data-timeline-event
      data-event-labels={buildEventLabelData(event)}
    >
      <div className="absolute -left-7 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 sm:-left-12">
        <span className="block h-3 w-3 rounded-full bg-[color:var(--accent-primary)]" aria-hidden />
      </div>

      <EventSummaryCard event={event} className="sm:ml-4" />
    </article>
  );
}
