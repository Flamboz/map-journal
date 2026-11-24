"use client";

import { useState } from "react";
import Image from "next/image";
import type { MapEventPhoto } from "../../lib/api";
import { getVideoPosterSrc, isVideoMedia } from "../../lib/media";
import { ChevronLeftIcon, ChevronRightIcon } from "../components/icons";

type EventPreviewMediaProps = {
  photos: MapEventPhoto[];
  eventName: string;
};

export function EventPreviewMedia({ photos, eventName }: EventPreviewMediaProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const currentPhoto = photos[Math.min(photoIndex, photos.length - 1)];

  if (!currentPhoto) {
    return (
      <div className="relative h-48 overflow-hidden bg-black sm:h-56">
        <div className="flex h-full w-full items-center justify-center text-sm text-gray-500">No attachments</div>
      </div>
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
        <Image
          src={currentPhoto.url}
          alt={`${eventName} attachment ${photoIndex + 1}`}
          fill
          unoptimized
          loader={({ src }) => src}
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
