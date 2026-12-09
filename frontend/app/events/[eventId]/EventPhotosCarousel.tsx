"use client";

import { type ChangeEvent, useEffect, useState } from "react";
import type { MapEventPhoto } from "../../../lib/api";
import { getNeighbourPhotoUrls, getVideoPosterSrc, isVideoMedia } from "../../../lib/media";
import { FadeInImage, usePreloadImages } from "../../components/FadeInImage";
import AttachmentViewerModal from "./AttachmentViewerModal";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, TrashIcon } from "../../components/icons";

type EventPhotosCarouselProps = {
  photos: MapEventPhoto[];
  eventName: string;
  isUpdatingPhotos?: boolean;
  onAddPhotos?: (files: File[]) => Promise<void>;
  onDeletePhoto?: (photoId: string) => void;
  onSetPreviewPhoto?: (photoId: string) => void;
};

export default function EventPhotosCarousel({
  photos,
  eventName,
  isUpdatingPhotos = false,
  onAddPhotos,
  onDeletePhoto,
  onSetPreviewPhoto,
}: EventPhotosCarouselProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const safePhotoIndex = photos.length > 0 ? Math.min(photoIndex, photos.length - 1) : 0;
  // The full-screen viewer shows the same photo, so loading ahead here serves it too.
  usePreloadImages(getNeighbourPhotoUrls(photos, safePhotoIndex));

  useEffect(() => {
    if (!isModalOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsModalOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen]);

  async function handleAddPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files ? Array.from(event.target.files) : [];
    if (!onAddPhotos || files.length === 0) {
      return;
    }

    try {
      await onAddPhotos(files);
    } finally {
      // reset input so the same file can be re-picked later
      event.target.value = "";
    }
  }

  function handleDeleteCurrentPhoto() {
    const currentPhoto = photos[safePhotoIndex];
    if (onDeletePhoto && currentPhoto) {
      onDeletePhoto(currentPhoto.id);
    }
  }

  function handleSetCurrentPhotoAsPreview() {
    const currentPhoto = photos[safePhotoIndex];
    if (onSetPreviewPhoto && currentPhoto && !isUpdatingPhotos && safePhotoIndex !== 0) {
      onSetPreviewPhoto(currentPhoto.id);
      setPhotoIndex(0);
    }
  }

  if (photos.length === 0) {
    return (
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 rounded-2xl bg-[color:var(--empty-bg)] px-5 py-3 text-sm text-gray-600 shadow-inner">
        <div className="flex items-center gap-2">
          <svg aria-hidden="true" className="h-5 w-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7" />
            <path strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" d="M8 3v4M16 3v4M3 11h18" />
          </svg>
          <span>No attachments available</span>
        </div>
        {onAddPhotos && (
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow">
            <PlusIcon />
            <span>Add attachment</span>
            <input
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleAddPhotos}
              className="sr-only"
              disabled={isUpdatingPhotos}
            />
          </label>
        )}

      </div>
    );
  }

  const currentPhoto = photos[safePhotoIndex] ?? photos[0];
  const hasMultiplePhotos = photos.length > 1;
  const isCurrentPreview = safePhotoIndex === 0;

  function showPreviousPhoto() {
    setPhotoIndex((previous) => (Math.min(previous, photos.length - 1) - 1 + photos.length) % photos.length);
  }

  function showNextPhoto() {
    setPhotoIndex((previous) => (Math.min(previous, photos.length - 1) + 1) % photos.length);
  }

  function openModal() {
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
  }

  return (
    <div className="relative">
      <div className="relative h-56 overflow-hidden rounded-2xl bg-black shadow-sm sm:h-72 md:h-96 lg:h-[360px]">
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
            alt={`${eventName} attachment ${safePhotoIndex + 1}`}
            className="object-contain"
          />
        )}
 
        {/* subtle gradient at bottom for better contrast with controls/text */}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/30 to-transparent pointer-events-none rounded-b-2xl" />
        {onAddPhotos && (
          <label className="absolute right-4 bottom-4 z-30 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-lg cursor-pointer">
            <PlusIcon />
            <span>Add attachment</span>
            <input
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleAddPhotos}
              className="sr-only"
              disabled={isUpdatingPhotos}
            />
          </label>
        )}

        {onDeletePhoto && (
          <button
            type="button"
            aria-label="Delete attachment"
            onClick={handleDeleteCurrentPhoto}
            disabled={isUpdatingPhotos}
            className="absolute left-3 top-3 z-50 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--danger)] text-white hover:bg-[color:var(--danger-strong)] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-red-200 shadow"
          >
            <TrashIcon className="h-5 w-5 text-white" />
          </button>
        )}

        {onSetPreviewPhoto && (
          <button
            type="button"
            aria-label="Set as preview"
            onClick={handleSetCurrentPhotoAsPreview}
            disabled={isUpdatingPhotos}
            className={`absolute right-3 top-3 z-50 inline-flex h-10 items-center gap-2 rounded-full px-3 py-1 text-sm font-medium shadow focus:outline-none focus:ring-2 ${isCurrentPreview ? 'bg-[color:var(--preview-bg)] text-[color:var(--preview-text)] hover:bg-[color:var(--preview-bg)] focus:ring-[color:var(--preview-hover)]' : 'bg-[color:var(--preview-bg)] text-[color:var(--preview-text)] hover:bg-[color:var(--preview-hover)] focus:ring-[color:var(--preview-hover)]'} ${isUpdatingPhotos ? 'opacity-60 pointer-events-none' : ''}`}
          >
            {isCurrentPreview ? (
              <svg aria-hidden="true" className="h-4 w-4 text-[color:var(--preview-text)]" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
              </svg>
            ) : (
              <svg aria-hidden="true" className="h-4 w-4 text-[color:var(--preview-text)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
              </svg>
            )}
            <span className="hidden sm:inline">Preview</span>
          </button>
        )}

          <button
          type="button"
          aria-label="Open attachment viewer"
          onClick={openModal}
            className="absolute inset-0 z-10 cursor-zoom-in"
        />

        {hasMultiplePhotos && (
          <>
            <button
              type="button"
              aria-label="Previous attachment"
              onClick={showPreviousPhoto}
              className="absolute left-3 top-1/2 z-20 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 border border-gray-100 pointer-coarse:h-11 pointer-coarse:w-11 text-amber-700 shadow-sm hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-200"
              >
                <ChevronLeftIcon />
              </button>
            <button
              type="button"
              aria-label="Next attachment"
              onClick={showNextPhoto}
              className="absolute right-3 top-1/2 z-20 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 border border-gray-100 pointer-coarse:h-11 pointer-coarse:w-11 text-amber-700 shadow-sm hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-200"
            >
              <ChevronRightIcon />
            </button>
          </>
        )}
      </div>

        <div className="mt-4 flex items-center justify-between">
        <p className="text-sm text-gray-600">Attachment {safePhotoIndex + 1} of {photos.length}</p>

        {isUpdatingPhotos && <span className="text-sm text-gray-600">Updating attachments...</span>}
      </div>

      {isModalOpen && (
        <AttachmentViewerModal
          photo={currentPhoto}
          eventName={eventName}
          photoIndex={safePhotoIndex}
          photoCount={photos.length}
          onPrevious={showPreviousPhoto}
          onNext={showNextPhoto}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
