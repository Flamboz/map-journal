import { useEffect } from "react";
import { Button, ButtonVariant } from "./Button";
import { useDialogFocus } from "./useDialogFocus";

type DeleteEventConfirmationModalProps = {
  isDeletingEvent: boolean;
  errorMessage?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DeleteEventConfirmationModal({
  isDeletingEvent,
  errorMessage = null,
  onCancel,
  onConfirm,
}: DeleteEventConfirmationModalProps) {
  const dialogRef = useDialogFocus<HTMLDivElement>();

  function handleCancel() {
    if (!isDeletingEvent) {
      onCancel();
    }
  }

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isDeletingEvent) onCancel();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDeletingEvent, onCancel]);

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-[1300] flex items-center justify-center p-4 outline-none"
      role="dialog"
      aria-modal="true"
      aria-label="Delete event confirmation"
    >
      <button
        type="button"
        aria-label="Close delete confirmation backdrop"
        onClick={handleCancel}
        className="absolute inset-0 bg-black/70"
      />

      <div className="relative z-[1301] w-full max-w-md rounded-[var(--radius-lg)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] p-5 shadow-lg">
        <h2 className="text-lg font-semibold text-slate-900">Delete event?</h2>
        <p className="mt-2 text-sm text-slate-600">This will permanently delete the event and all associated attachments.</p>

        <div className="mt-4 flex justify-end gap-2">
          <Button variant={ButtonVariant.Secondary} onClick={handleCancel} disabled={isDeletingEvent}>
            Cancel
          </Button>
          <Button variant={ButtonVariant.Danger} onClick={onConfirm} disabled={isDeletingEvent}>
            {isDeletingEvent ? "Deleting..." : "Delete"}
          </Button>
        </div>

        {errorMessage && <p className="mt-3 text-sm text-red-600">{errorMessage}</p>}
      </div>
    </div>
  );
}
