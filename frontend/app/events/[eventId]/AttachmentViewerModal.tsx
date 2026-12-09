"use client";

import type { MapEventPhoto } from "../../../lib/api";
import { getVideoPosterSrc, isVideoMedia } from "../../../lib/media";
import { FadeInImage } from "../../components/FadeInImage";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "../../components/icons";
import { IconButton, IconButtonVariant } from "../../components/IconButton";
import { useDialogFocus } from "../../components/useDialogFocus";

type AttachmentViewerModalProps = {
  photo: MapEventPhoto;
  eventName: string;
  photoIndex: number;
  photoCount: number;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
};

export default function AttachmentViewerModal({
  photo,
  eventName,
  photoIndex,
  photoCount,
  onPrevious,
  onNext,
  onClose,
}: AttachmentViewerModalProps) {
  const dialogRef = useDialogFocus<HTMLDivElement>();

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-[1300] flex items-center justify-center p-3 outline-none sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Attachment viewer"
    >
      <button
        type="button"
        aria-label="Close attachment viewer backdrop"
        onClick={onClose}
        className="absolute inset-0 bg-black/70"
      />

      <div className="relative z-[1301] max-h-full w-full max-w-5xl overflow-y-auto rounded-[var(--radius-lg)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] p-3 shadow-lg sm:p-4">
        {/* Inside the photo, in the same style as the viewer's arrows, rather than straddling its corner. */}
        <IconButton
          aria-label="Close attachment viewer"
          variant={IconButtonVariant.Overlay}
          onClick={onClose}
          className="absolute right-6 top-6 z-30 sm:right-7 sm:top-7"
        >
          <CloseIcon />
        </IconButton>

        <div className="relative h-[60dvh] overflow-hidden rounded-[var(--radius-md)] bg-black sm:h-[70dvh]">
          {isVideoMedia(photo) ? (
            <video
              key={photo.id}
              src={getVideoPosterSrc(photo.url)}
              className="h-full w-full object-contain"
              controls
              playsInline
              preload="metadata"
            />
          ) : (
            <FadeInImage
              src={photo.displayUrl}
              alt={`${eventName} attachment ${photoIndex + 1}`}
              className="h-full w-full object-contain"
            />
          )}

          {photoCount > 1 && (
            <>
              <IconButton
                aria-label="Previous attachment in modal"
                variant={IconButtonVariant.Overlay}
                onClick={onPrevious}
                className="absolute top-1/2 z-20 -translate-y-1/2 left-3"
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </IconButton>
              <IconButton
                aria-label="Next attachment in modal"
                variant={IconButtonVariant.Overlay}
                onClick={onNext}
                className="absolute top-1/2 z-20 -translate-y-1/2 right-3"
              >
                <ChevronRightIcon className="h-5 w-5" />
              </IconButton>
            </>
          )}
        </div>

        <p className="mt-3 text-sm text-slate-600">
          Attachment {photoIndex + 1} of {photoCount}
        </p>
      </div>
    </div>
  );
}
