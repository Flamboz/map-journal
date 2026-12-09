"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { MapEvent } from "../../lib/api";
import DeleteEventConfirmationModal from "../components/DeleteEventConfirmationModal";
import { EventSummaryCard } from "../components/EventSummaryCard";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, PencilIcon, TrashIcon } from "../components/icons";
import { useDeleteEvent } from "../components/useDeleteEvent";
import { useDialogFocus } from "../components/useDialogFocus";
import { IconButton, IconButtonVariant } from "../components/IconButton";

type EventPreviewModalProps = {
  events: MapEvent[];
  currentIndex: number;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onDelete: (eventId: string) => void;
};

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
  const hasFooter = canEdit || events.length > 1;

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
        <IconButton aria-label="Close" title="Close" className="absolute -right-2 -top-2 z-[1202]" onClick={onClose}>
          <CloseIcon />
        </IconButton>

        <div className="min-h-0 overflow-y-auto rounded-[var(--radius-lg)] shadow-lg">
          <EventSummaryCard
            key={currentEvent.id}
            event={currentEvent}
            footer={
              hasFooter && (
                <div className="flex items-center justify-between gap-3 border-t border-[color:var(--border-soft)] px-3 py-1.5">
                  {events.length > 1 ? (
                    <div className="flex items-center gap-1">
                      <IconButton aria-label="Previous event" variant={IconButtonVariant.Plain} onClick={onPrevious}>
                        <ChevronLeftIcon />
                      </IconButton>
                      <span className="min-w-[2.5rem] text-center text-xs text-slate-500">
                        {currentIndex + 1}/{events.length}
                      </span>
                      <IconButton aria-label="Next event" variant={IconButtonVariant.Plain} onClick={onNext}>
                        <ChevronRightIcon />
                      </IconButton>
                    </div>
                  ) : (
                    <span />
                  )}

                  {canEdit && (
                    <div className="flex items-center gap-1">
                      <IconButton
                        aria-label="Edit event"
                        variant={IconButtonVariant.Plain}
                        onClick={() => {
                          router.push(`/events/${currentEvent.id}?edit=true`);
                          onClose();
                        }}
                      >
                        <PencilIcon className="h-5 w-5" />
                      </IconButton>
                      <IconButton aria-label="Delete event" variant={IconButtonVariant.Plain} onClick={deletion.openConfirm}>
                        <TrashIcon className="h-5 w-5" />
                      </IconButton>
                    </div>
                  )}
                </div>
              )
            }
          />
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
