import Link from "next/link";
import type { ReactNode } from "react";
import type { MapEvent } from "../../lib/api";
import { formatEventDateRange } from "../../lib/dates";
import { EventCardPhoto } from "./EventCardPhoto";
import StarRating from "./StarRating";
import { TEXT_LINK_CLASS } from "./Button";

type EventSummaryCardProps = {
  event: MapEvent;
  /** Classes for the outer box, such as spacing from a timeline line. */
  className?: string;
  /** Extra actions under the card content, such as the map popup's edit and delete. */
  footer?: ReactNode;
};

function buildMetaText(event: MapEvent): string {
  const dateText = formatEventDateRange(event.startDate, event.endDate);
  return [dateText, event.city].filter((part) => Boolean(part && part.trim())).join(" · ");
}

/**
 * One event as a card: photo, name, date and place, rating, description,
 * labels and a link to the full event. The timeline and the map popup both use
 * it so they look the same.
 *
 * The layout follows the card's width, not the screen's: from 460px wide it
 * puts a small square photo beside the text. The timeline card is wider than
 * that from a 640px screen up, while the map popup is at most 448px and so
 * always stacks the photo on top.
 */
export function EventSummaryCard({ event, className = "", footer }: EventSummaryCardProps) {
  const hasRating = event.rating != null;

  return (
    <div className={`@container min-w-0 flex-1 ${className}`}>
      {/* The whole card opens the event: the "View full" link is stretched over it (see below). */}
      <div className="paper-card relative flex flex-col transition hover:border-[color:var(--accent-weak)]">
        <div className="flex flex-col gap-3 p-3 @min-[460px]:flex-row @min-[460px]:items-start @min-[460px]:gap-4 @min-[460px]:p-4">
          <EventCardPhoto photos={event.photos ?? []} eventName={event.name} />

          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-3 @min-[460px]:gap-4">
              <div className="min-w-0 flex-1">
                <h4 className="break-words text-base font-medium text-slate-900 @min-[460px]:text-lg">{event.name}</h4>
                <div className="mt-1 text-xs text-slate-500 @min-[460px]:text-sm">{buildMetaText(event)}</div>
              </div>

              {hasRating && (
                <div className="flex shrink-0 flex-col items-end">
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-slate-700 @min-[460px]:hidden">
                    <span className="text-[color:var(--star)]">★</span>
                    {event.rating}/10
                  </span>

                  <div className="hidden @min-[460px]:block">
                    <div className="text-sm">
                      <StarRating rating={event.rating} className="inline-block" />
                    </div>
                    <div className="mt-2 text-right text-sm text-slate-500">{event.rating}/10</div>
                  </div>
                </div>
              )}
            </div>

            {event.description && (
              <p className="mt-2 line-clamp-4 text-sm text-slate-700 @min-[460px]:mt-3 @min-[460px]:line-clamp-none">
                {event.description}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2 @min-[460px]:mt-4">
              {(event.labels ?? []).map((label) => (
                <span
                  key={label}
                  className="rounded-full border border-[color:var(--border-soft)] bg-[color:var(--paper-muted)] px-3 py-1 text-xs text-slate-700 @min-[460px]:text-sm"
                >
                  {label}
                </span>
              ))}

              <Link
                href={`/events/${encodeURIComponent(event.id)}`}
                aria-label={`View full: ${event.name}`}
                // after: covers the card so a tap anywhere opens it; photo arrows and the footer sit above it.
                className={`${TEXT_LINK_CLASS} ml-auto whitespace-nowrap after:absolute after:inset-0 after:rounded-[var(--radius-lg)] after:content-['']`}
              >
                View full →
              </Link>
            </div>
          </div>
        </div>

        {footer && <div className="relative z-10">{footer}</div>}
      </div>
    </div>
  );
}
