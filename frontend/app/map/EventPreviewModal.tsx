"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { MapEvent } from "../../lib/api";
import { formatEventDateRange } from "../../lib/dates";
import DeleteEventConfirmationModal from "../components/DeleteEventConfirmationModal";
import EmptyValue from "../components/EmptyValue";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon, PencilIcon, TrashIcon } from "../components/icons";
import StarRating from "../components/StarRating";
import { useDeleteEvent } from "../components/useDeleteEvent";
import { useDialogFocus } from "../components/useDialogFocus";
import { EventPreviewMedia } from "./EventPreviewMedia";

type EventPreviewModalProps = {
  events: MapEvent[];
  currentIndex: number;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onDelete: (eventId: string) => void;
};

const ICON_BUTTON_CLASS =
  "inline-flex h-9 w-9 items-center justify-center rounded-md border bg-white text-gray-700 hover:bg-gray-50 pointer-coarse:h-11 pointer-coarse:w-11";
const EVENT_STEP_BUTTON_CLASS =
  "inline-flex h-8 w-8 items-center justify-center rounded-md border bg-white text-gray-700 hover:bg-gray-50 pointer-coarse:h-11 pointer-coarse:w-11";

function EventPreviewHeader({ event }: { event: MapEvent }) {
  return (
    <div
      className="flex items-start justify-between px-4 py-4"
      style={{ background: "linear-gradient(135deg, var(--modal-hero-1) 0%, var(--modal-hero-2) 100%)" }}
    >
      <div className="min-w-0 pr-12">
        <h3 className="break-words text-2xl font-semibold text-white" style={{ fontFamily: "var(--font-heading)" }}>
          {event.name}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-2 gap-y-2">
          <span
            className="inline-flex flex-shrink-0 items-center gap-2 rounded-full px-3 py-1 text-xs font-medium"
            style={{ background: "transparent", border: "1px solid rgba(var(--white-rgb),0.12)" }}
          >
            <CalendarIcon className="h-4 w-4 text-white/90" />
            <span className="text-xs text-white/90">{formatEventDateRange(event.startDate, event.endDate)}</span>
          </span>

          {event.labels.slice(0, 5).map((label) => (
            <span
              key={label}
              className="inline-flex flex-shrink-0 items-center rounded-full px-3 py-1 text-xs font-medium text-white"
              style={{ background: "var(--accent-primary)", border: "1px solid var(--accent-primary-strong)" }}
            >
              {label}
            </span>
          ))}

          {event.visitCompany && (
            <span
              className="inline-flex flex-shrink-0 items-center rounded-full px-3 py-1 text-xs font-medium text-white"
              style={{ background: "var(--badge-visit-bg)", border: "1px solid var(--badge-visit-border)" }}
            >
              {event.visitCompany}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function EventPreviewModal({ events, currentIndex, onClose, onPrevious, onNext, onDelete }: EventPreviewModalProps) {
  const router = useRouter();
  const currentEvent = events[currentIndex];
  const dialogRef = useDialogFocus<HTMLDivElement>();
  const deletion = useDeleteEvent((outcome) => {
    if (currentEvent) {
      onDelete(currentEvent.id);
    }
    onClose();
    if (outcome === "deleted") {
      router.refresh();
    }
  });
  const { isConfirmOpen } = deletion;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isConfirmOpen) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isConfirmOpen, onClose]);

  if (!currentEvent) {
    return null;
  }

  const canEdit = currentEvent.accessLevel === "owner";

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="absolute inset-0 z-[1200] flex items-center justify-center p-4 outline-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Event preview: ${currentEvent.name}`}
    >
      <button type="button" aria-label="Close event preview" className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className="relative z-[1201] flex max-h-full w-full max-w-md flex-col">
        <button
          type="button"
          aria-label="Close"
          className="absolute right-3 top-3 z-[1202] inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 pointer-coarse:h-11 pointer-coarse:w-11 bg-[color:var(--modal-close-bg)] text-[color:var(--modal-close-text)] shadow-md"
          onClick={onClose}
          title="Close"
        >
          <CloseIcon />
        </button>

        <div className="paper-card flex min-h-0 flex-col overflow-hidden rounded-lg bg-white shadow-lg">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <EventPreviewHeader event={currentEvent} />
            <EventPreviewMedia key={currentEvent.id} photos={currentEvent.photos} eventName={currentEvent.name} />

            <div className="space-y-3 p-4">
              {currentEvent.description && <p className="line-clamp-4 text-sm text-gray-700">{currentEvent.description}</p>}
              {currentEvent.rating !== null ? (
                <div className="flex items-center gap-2">
                  <div className="text-sm font-medium text-gray-600">Rating</div>
                  <StarRating rating={currentEvent.rating} className="text-sm" />
                  <div className="text-sm font-medium text-gray-800">{currentEvent.rating}/10</div>
                </div>
              ) : (
                <EmptyValue value={undefined} placeholder="Not rated" className="text-sm text-gray-600" />
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-b-md border-t border-[color:var(--border-soft)] bg-[color:var(--actionbar-bg)] p-3 sm:p-4">
            <div className="flex items-center gap-2">
              {events.length > 1 && (
                <div className="flex items-center gap-1">
                  <button type="button" aria-label="Previous event" className={EVENT_STEP_BUTTON_CLASS} onClick={onPrevious}>
                    <ChevronLeftIcon />
                  </button>
                  <span className="min-w-[2.5rem] text-center text-xs text-gray-500">
                    {currentIndex + 1}/{events.length}
                  </span>
                  <button type="button" aria-label="Next event" className={EVENT_STEP_BUTTON_CLASS} onClick={onNext}>
                    <ChevronRightIcon />
                  </button>
                </div>
              )}
              {canEdit && (
                <>
                  <button
                    type="button"
                    aria-label="Edit event"
                    className={ICON_BUTTON_CLASS}
                    onClick={() => {
                      router.push(`/events/${currentEvent.id}?edit=true`);
                      onClose();
                    }}
                  >
                    <PencilIcon className="h-5 w-5" />
                  </button>

                  <button type="button" aria-label="Delete event" className={ICON_BUTTON_CLASS} onClick={deletion.openConfirm}>
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            <Link
              href={`/events/${currentEvent.id}`}
              className="inline-flex items-center rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 pointer-coarse:min-h-11"
            >
              View full →
            </Link>
          </div>
        </div>
      </div>

      {isConfirmOpen && canEdit && (
        <DeleteEventConfirmationModal
          isDeletingEvent={deletion.isDeleting}
          errorMessage={deletion.deleteError}
          onCancel={deletion.closeConfirm}
          onConfirm={() => void deletion.confirmDelete(currentEvent.id)}
        />
      )}
    </div>
  );
}
