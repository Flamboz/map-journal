"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import type { ReactNode } from "react";
import { ButtonVariant, buttonClassName } from "../../components/Button";
import { LockIcon } from "../../components/icons";
import StarRating from "../../components/StarRating";
import type { MapEvent } from "../../../lib/api";
import { formatEventLocation, getEventMapHref } from "./eventLocation";

// Leaflet needs the browser, so the preview map only loads there.
const EventLocationMap = dynamic(() => import("./EventLocationMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[color:var(--paper-muted)]" />,
});

type EventDetailsReadOnlyViewProps = {
  event: MapEvent;
  dateText: string;
};

const CHIP_CLASS =
  "max-w-full break-all rounded-full border border-[color:var(--border-soft)] bg-[color:var(--paper-muted)] px-3 py-1 text-sm text-slate-700";

function DetailRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:gap-4">
      <dt className="text-sm text-slate-500 sm:w-32 sm:shrink-0 sm:pt-0.5">{term}</dt>
      <dd className="min-w-0 flex-1 text-slate-900">{children}</dd>
    </div>
  );
}

function SharingRow({ event }: { event: MapEvent }) {
  if (event.accessLevel === "shared") {
    return (
      <DetailRow term="Shared by">
        <span className={CHIP_CLASS}>{event.ownerEmail || "Someone"}</span>
      </DetailRow>
    );
  }

  if (event.visibility === "share_with" && event.sharedWithEmails.length > 0) {
    return (
      <DetailRow term="Shared with">
        <div className="flex flex-wrap gap-2">
          {event.sharedWithEmails.map((email) => (
            <span key={email} className={CHIP_CLASS}>
              {email}
            </span>
          ))}
        </div>
      </DetailRow>
    );
  }

  return (
    <DetailRow term="Visibility">
      <span className="inline-flex items-center gap-2">
        <LockIcon className="h-4 w-4 text-slate-500" />
        Private
      </span>
    </DetailRow>
  );
}

/**
 * The full event, laid out like the event cards on the map and timeline: name,
 * date and place, rating, description and labels, then the remaining details.
 * Fields without a value are left out rather than shown as "None".
 */
export default function EventDetailsReadOnlyView({ event, dateText }: EventDetailsReadOnlyViewProps) {
  const metaText = [dateText, event.city].filter((part) => Boolean(part && part.trim())).join(" · ");

  return (
    <article className="paper-card p-4 sm:p-6">
      <h1 className="break-words text-2xl text-slate-900 sm:text-3xl">{event.name}</h1>
      {metaText && <p className="mt-1 text-sm text-slate-500">{metaText}</p>}

      {event.rating != null && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <StarRating rating={event.rating} />
          <span className="text-sm text-slate-500">{event.rating}/10</span>
        </div>
      )}

      {event.description && <p className="mt-4 whitespace-pre-line text-base text-slate-700">{event.description}</p>}

      {event.labels.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {event.labels.map((label) => (
            <span key={label} className={CHIP_CLASS}>
              {label}
            </span>
          ))}
        </div>
      )}

      <dl className="mt-4 divide-y divide-[color:var(--border-soft)] border-t border-[color:var(--border-soft)]">
        {event.visitCompany && <DetailRow term="Visit company">{event.visitCompany}</DetailRow>}

        <DetailRow term="Location">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{formatEventLocation(event)}</span>
            <Link href={getEventMapHref(event.id)} className={buttonClassName({ variant: ButtonVariant.Secondary })}>
              Show on map
            </Link>
          </div>
          <div className="relative mt-3 h-40 overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--border-soft)]">
            <EventLocationMap lat={event.lat} lng={event.lng} />
            {/* The whole preview opens the map; the "Show on map" link above is the one screen readers and keyboards use. */}
            <Link
              href={getEventMapHref(event.id)}
              tabIndex={-1}
              aria-hidden="true"
              className="absolute inset-0 z-[500]"
            />
          </div>
        </DetailRow>

        <SharingRow event={event} />
      </dl>
    </article>
  );
}
