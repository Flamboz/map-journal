"use client";

import { useEffect, useRef } from "react";

type DiscardChangesPromptProps = {
  message: string;
  isBusy?: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
};

export function DiscardChangesPrompt({
  message,
  isBusy = false,
  onKeepEditing,
  onDiscard,
}: DiscardChangesPromptProps) {
  const keepEditingRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    keepEditingRef.current?.focus();
  }, []);

  return (
    <div role="alertdialog" aria-label={message} className="flex flex-wrap items-center justify-end gap-2">
      <p className="mr-auto text-sm font-medium text-slate-800">{message}</p>
      <button
        ref={keepEditingRef}
        type="button"
        onClick={onKeepEditing}
        disabled={isBusy}
        className="rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-[color:var(--paper-muted)] disabled:opacity-60 pointer-coarse:min-h-11"
      >
        Keep editing
      </button>
      <button
        type="button"
        onClick={onDiscard}
        disabled={isBusy}
        className="rounded-[var(--radius-md)] border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60 pointer-coarse:min-h-11"
      >
        Discard
      </button>
    </div>
  );
}
