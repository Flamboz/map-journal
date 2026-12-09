"use client";

import { useState } from "react";
import { selectValidAttachments } from "../../lib/attachmentRules";
import { useObjectUrls } from "../components/useObjectUrls";
import { MediaThumbnail } from "../components/MediaThumbnail";
import { AttachmentPreviewModal } from "./AttachmentPreviewModal";
import { AttachmentUploadModal } from "./AttachmentUploadModal";

type AttachmentGridProps = {
  files: File[];
  onChange: (files: File[]) => void;
};

export function AttachmentGrid({ files, onChange }: AttachmentGridProps) {
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [rejectionMessage, setRejectionMessage] = useState<string | null>(null);

  const objectUrls = useObjectUrls(files);

  function addFiles(newFiles: File[]) {
    const selection = selectValidAttachments(newFiles);
    setRejectionMessage(selection.rejectionMessage);
    if (selection.accepted.length > 0) {
      onChange([...files, ...selection.accepted]);
    }
  }


  function handleRemove(index: number) {
    onChange(files.filter((_, i) => i !== index));
  }

  return (
    <>

      <div className="grid grid-cols-3 gap-2">
        {files.map((file, index) => {
          const isVideo = file.type.startsWith("video/");
          const url = objectUrls[index];

          return (
            <div
              key={index}
              className="relative aspect-square overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-muted)]"
            >
              <button
                type="button"
                aria-label={`Preview ${file.name}`}
                onClick={() => setPreviewFile(file)}
                className="block h-full w-full cursor-pointer"
              >
                {url ? (
                  <MediaThumbnail src={url} isVideo={isVideo} alt={file.name} />
                ) : (
                  <div className="h-full w-full bg-[color:var(--paper-muted)]" />
                )}
              </button>

              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => handleRemove(index)}
                className="absolute right-1 top-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                <svg
                  aria-hidden="true"
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 6l12 12" />
                  <path d="M18 6L6 18" />
                </svg>
              </button>
            </div>
          );
        })}

        <button
          type="button"
          aria-label="Add attachment"
          onClick={() => setIsUploadModalOpen(true)}
          className="aspect-square flex items-center justify-center rounded-[var(--radius-md)] border-2 border-dashed border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] text-slate-500 transition-colors hover:border-[color:var(--accent-primary)] hover:text-[color:var(--accent-primary)]"
        >
          <svg
            aria-hidden="true"
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>


      {rejectionMessage && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {rejectionMessage}
        </p>
      )}

      {previewFile && (
        <AttachmentPreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
      )}

      {isUploadModalOpen && (
        <AttachmentUploadModal
          onAdd={addFiles}
          onClose={() => setIsUploadModalOpen(false)}
        />
      )}
    </>
  );
}
