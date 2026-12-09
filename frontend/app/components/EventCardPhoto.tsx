"use client";

import { useState } from "react";
import { MediaThumbnail } from "./MediaThumbnail";
import { isVideoMedia } from "../../lib/media";
import type { MapEventPhoto } from "../../lib/api";

type EventCardPhotoProps = {
  photos: MapEventPhoto[];
  eventName: string;
};

const ARROW_BUTTON_CLASS =
  "absolute top-1/2 z-10 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 @min-[460px]:h-5 @min-[460px]:w-5 @max-[460px]:pointer-coarse:h-10 @max-[460px]:pointer-coarse:w-10";

/**
 * The photo strip of an event card. Sizes follow the card's own width (see
 * EventSummaryCard), so a wide card shows a small square and a narrow one a
 * full-width banner.
 */
export function EventCardPhoto({ photos, eventName }: EventCardPhotoProps) {
  const [index, setIndex] = useState(0);

  if (photos.length === 0) return null;

  const currentIndex = Math.min(index, photos.length - 1);
  const current = photos[currentIndex];
  const hasMultiple = photos.length > 1;

  return (
    <div className="relative h-40 w-full flex-shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-[color:var(--paper-muted)] @min-[460px]:aspect-square @min-[460px]:h-auto @min-[460px]:w-24">
      <MediaThumbnail
        src={current.thumbUrl}
        isVideo={isVideoMedia(current)}
        alt={`${eventName} attachment ${currentIndex + 1}`}
        playBadgeClassName="h-10 w-10 @min-[460px]:h-7 @min-[460px]:w-7"
      />

      {hasMultiple && (
        <>
          <button
            type="button"
            aria-label="Previous attachment"
            onClick={() => setIndex((i) => (i - 1 + photos.length) % photos.length)}
            className={`${ARROW_BUTTON_CLASS} left-1 @min-[460px]:left-0.5`}
          >
            <svg aria-hidden="true" className="h-4 w-4 @min-[460px]:h-3 @min-[460px]:w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Next attachment"
            onClick={() => setIndex((i) => (i + 1) % photos.length)}
            className={`${ARROW_BUTTON_CLASS} right-1 @min-[460px]:right-0.5`}
          >
            <svg aria-hidden="true" className="h-4 w-4 @min-[460px]:h-3 @min-[460px]:w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>

          <span className="absolute bottom-1 right-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white @min-[460px]:hidden">
            {currentIndex + 1}/{photos.length}
          </span>
        </>
      )}
    </div>
  );
}
