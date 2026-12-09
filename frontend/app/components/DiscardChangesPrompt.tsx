"use client";

import { useEffect, useRef } from "react";
import { Button, ButtonVariant } from "./Button";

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
      <Button ref={keepEditingRef} variant={ButtonVariant.Secondary} onClick={onKeepEditing} disabled={isBusy}>
        Keep editing
      </Button>
      <Button variant={ButtonVariant.DangerQuiet} onClick={onDiscard} disabled={isBusy}>
        Discard
      </Button>
    </div>
  );
}
