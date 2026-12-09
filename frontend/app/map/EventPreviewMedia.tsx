"use client";

import { useState } from "react";
import type { MapEventPhoto } from "../../lib/api";
import { getNeighbourPhotoUrls, getVideoPosterSrc, isVideoMedia } from "../../lib/media";
import { FadeInImage, usePreloadImages } from "../components/FadeInImage";
import { ChevronLeftIcon, ChevronRightIcon } from "../components/icons";

type EventPreviewMediaProps = {
  photos: MapEventPhoto[];
  eventName: string;
};

export function EventPreviewMedia({ photos, eventName }: EventPreviewMediaProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const currentPhoto = photos[Math.min(photoIndex, photos.length - 1)];
  usePreloadImages(getNeighbourPhotoUrls(photos, photoIndex));

  if (!currentPhoto) {
    return (
      <p className="border-b border-[color:var(--border-soft)] px-5 py-3 text-sm text-slate-500">No attachments</p>
    );
  }

  return (
    <div className="relative h-48 overflow-hidden bg-black sm:h-56">
      {isVideoMedia(currentPhoto) ? (
        <video
          key={currentPhoto.id}
          src={getVideoPosterSrc(currentPhoto.url)}
          className="h-full w-full object-contain"
          controls
          playsInline
          preload="metadata"
        />
      ) : (
        <FadeInImage
          src={currentPhoto.displayUrl}
          alt={`${eventName} attachment ${photoIndex + 1}`}
          className="object-contain"
        />
      )}

      {photos.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous attachment"
            className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-white/80 p-2 text-gray-800 hover:bg-white pointer-coarse:p-3"
            onClick={() => setPhotoIndex((index) => (index - 1 + photos.length) % photos.length)}
          >
            <ChevronLeftIcon />
          </button>
          <button
            type="button"
            aria-label="Next attachment"
            className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-white/80 p-2 text-gray-800 hover:bg-white pointer-coarse:p-3"
            onClick={() => setPhotoIndex((index) => (index + 1) % photos.length)}
          >
            <ChevronRightIcon />
          </button>
        </>
      )}

      <div
        className="absolute bottom-2 right-2 rounded-full px-2 py-0.5 text-xs font-medium text-white"
        style={{ background: "rgba(var(--overlay-rgb),0.85)" }}
      >
        {photoIndex + 1} / {photos.length}
      </div>
    </div>
  );
}
