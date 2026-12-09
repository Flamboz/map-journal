"use client";

import { useEffect, useMemo } from "react";
import { useObjectUrls } from "../components/useObjectUrls";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useDialogFocus } from "../components/useDialogFocus";

type AttachmentPreviewModalProps = {
  file: File;
  onClose: () => void;
};

export function AttachmentPreviewModal({ file, onClose }: AttachmentPreviewModalProps) {
  const isVideo = file.type.startsWith("video/");
  const dialogRef = useDialogFocus<HTMLDivElement>();

  const files = useMemo(() => [file], [file]);
  const [objectUrl] = useObjectUrls(files);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-[1300] flex items-center justify-center p-4 outline-none"
      role="dialog"
      aria-modal="true"
      aria-label="Attachment preview"
    >
      <button
        type="button"
        aria-label="Close preview"
        className="absolute inset-0 bg-black/80"
        onClick={onClose}
      />

      <div className="relative z-[1301] max-h-full w-full max-w-4xl overflow-y-auto">
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute right-3 top-3 z-[1302] inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/60 pointer-coarse:h-11 pointer-coarse:w-11 text-white shadow-md hover:bg-black/80"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 6l12 12" />
            <path d="M18 6L6 18" />
          </svg>
        </button>

        <div className="overflow-hidden rounded-[var(--radius-lg)] bg-black">
          {isVideo ? (
            <video
              src={objectUrl}
              className="max-h-[70dvh] w-full object-contain sm:max-h-[80dvh]"
              controls
              playsInline
              autoPlay
            />
          ) : (
            <div className="relative h-[70dvh] sm:h-[80dvh]">
              <Image
                src={objectUrl}
                alt={file.name}
                fill
                unoptimized
                loader={({ src }) => src}
                className="object-contain"
              />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
