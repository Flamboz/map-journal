import Link from "next/link";
import { ButtonVariant, buttonClassName } from "../../components/Button";
import type { MapEvent } from "../../../lib/api";
import StarRating from "../../components/StarRating";
import EmptyValue from "../../components/EmptyValue";
import { formatEventLocation, getEventMapHref } from "./eventLocation";

type EventDetailsReadOnlyViewProps = {
  event: MapEvent;
  dateText: string;
};

export default function EventDetailsReadOnlyView({ event, dateText }: EventDetailsReadOnlyViewProps) {
  const rating = event.rating ?? 0;
  const { sharedWithEmails, visitCompany } = event;
  const isSharedWithViewer = event.accessLevel === "shared";
  const sharingHeading = isSharedWithViewer ? "SHARED BY" : "SHARED WITH";
  const sharingEmails = isSharedWithViewer ? [event.ownerEmail].filter(Boolean) : sharedWithEmails;

  return (
    <div className="space-y-6">
      <div className="mx-auto w-full max-w-3xl">
        <div className="relative rounded-2xl bg-gradient-to-r from-slate-900/95 to-slate-800/95 p-5 text-white shadow-md sm:p-6">
          <h1 className="break-words text-2xl font-semibold sm:text-3xl">{event.name}</h1>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg bg-white p-4 shadow-sm sm:p-5">
          <p className="text-xs font-medium text-gray-500">DATE</p>
          <p className="mt-2 text-lg text-gray-900">
            <EmptyValue
              value={dateText}
              placeholder="None"
              className="text-lg text-gray-900"
              placeholderClassName="text-lg italic text-gray-500"
            />
          </p>
        </div>

        <div className="rounded-lg bg-white p-4 shadow-sm sm:p-5">
          <p className="text-xs font-medium text-gray-500">VISIBILITY</p>
          <p className="mt-2 text-lg text-gray-900">{event.visibility === "share_with" ? "Shared" : "Private"}</p>
        </div>

        <div className="rounded-lg bg-white p-4 shadow-sm sm:p-5">
          <p className="text-xs font-medium text-gray-500">VISIT COMPANY</p>
          <p className="mt-2 text-lg text-gray-900">
            <EmptyValue
              value={visitCompany}
              placeholder="None"
              className="text-lg text-gray-900"
              placeholderClassName="text-lg italic text-gray-500"
            />
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-4 shadow-sm sm:p-5">
          <div>
            <p className="text-xs font-medium text-gray-500">LOCATION</p>
            <p className="mt-2 text-base text-gray-900">{formatEventLocation(event)}</p>
          </div>
          <Link
            href={getEventMapHref(event.id)}
            className={buttonClassName({ variant: ButtonVariant.Secondary })}
          >
            Show on map
          </Link>
        </div>

        <div className="rounded-lg bg-white p-4 shadow-sm sm:p-5">
          <p className="text-xs font-medium text-gray-500">DESCRIPTION</p>
          <p className="mt-2 text-base text-gray-700">
            <EmptyValue
              value={event.description}
              placeholder="None"
              className="text-base text-gray-700"
              placeholderClassName="text-base italic text-gray-500"
            />
          </p>
        </div>

        <div className="rounded-lg bg-white p-4 shadow-sm sm:p-5">
          <p className="text-xs font-medium text-gray-500">RATING</p>
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-4">
              {rating === 0 ? (
                <EmptyValue
                  value={undefined}
                  placeholder="Not rated"
                  className="text-base text-gray-900"
                  placeholderClassName="text-base italic text-gray-500"
                />
              ) : (
                <StarRating rating={rating} />
              )}
            </div>
            <div className="text-sm text-gray-700">
              <EmptyValue
                value={rating > 0 ? `${rating}/10` : undefined}
                placeholder="Not rated"
                className="text-sm text-gray-700"
                placeholderClassName="text-sm italic text-gray-500"
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-white p-4 shadow-sm sm:p-5">
          <p className="text-xs font-medium text-gray-500">LABELS</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {event.labels.length ? (
              event.labels.map((label) => (
                <span key={label} className="rounded-full border border-gray-200 bg-[color:var(--background-2)] px-3 py-1 text-sm text-[color:var(--foreground)]">{label}</span>
              ))
            ) : (
              <EmptyValue placeholder="None" className="text-sm text-gray-700" placeholderClassName="text-sm italic text-gray-500" />
            )}
          </div>
        </div>

        <div className="rounded-lg bg-white p-4 shadow-sm sm:p-5">
          <p className="text-xs font-medium text-gray-500">{sharingHeading}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {sharingEmails.length > 0 ? (
              sharingEmails.map((email) => (
                <span
                  key={email}
                  className="max-w-full break-all rounded-full border border-gray-200 bg-[color:var(--background-2)] px-3 py-1 text-sm text-[color:var(--foreground)]"
                >
                  {email}
                </span>
              ))
            ) : (
              <EmptyValue placeholder="None" className="text-sm text-gray-700" placeholderClassName="text-sm italic text-gray-500" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
