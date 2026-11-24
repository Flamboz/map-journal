"use client";

import Image from "next/image";
import type { MapEventPhoto } from "../../../lib/api";
import { getVideoPosterSrc, isVideoMedia } from "../../../lib/media";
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

      <div className="relative z-[1301] max-h-full w-full max-w-5xl overflow-y-auto rounded-xl bg-white p-3 shadow-lg sm:p-4">
        <button
          type="button"
          aria-label="Close attachment viewer"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 inline-flex h-9 min-w-9 items-center justify-center rounded bg-white/90 px-2 text-lg font-semibold text-gray-800 pointer-coarse:h-11 pointer-coarse:min-w-11"
        >
          ×
        </button>

        <div className="relative h-[60dvh] overflow-hidden rounded-lg bg-black sm:h-[70dvh]">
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
            <Image
              src={photo.url}
              alt={`${eventName} attachment ${photoIndex + 1}`}
              fill
              unoptimized
              loader={({ src }) => src}
              className="h-full w-full object-contain"
            />
          )}

          {photoCount > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous attachment in modal"
                onClick={onPrevious}
                className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 border border-gray-100 text-amber-800 shadow-sm hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-200"
              >
                <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Next attachment in modal"
                onClick={onNext}
                className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 border border-gray-100 text-amber-800 shadow-sm hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-200"
              >
                <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </>
          )}
        </div>

        <p className="mt-3 text-sm text-gray-600">
          Attachment {photoIndex + 1} of {photoCount}
        </p>
      </div>
    </div>
  );
}
