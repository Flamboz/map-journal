"use client";

import { useState } from "react";
import { deleteEvent } from "../../lib/api";
import { getApiErrorMessage, isApiErrorCode } from "../../lib/api/errors";
import { useAuthSession } from "../../lib/useAuthSession";

export type DeleteEventOutcome = "deleted" | "not-found";

export function useDeleteEvent(onDeleted: (outcome: DeleteEventOutcome) => void) {
  const { authToken } = useAuthSession();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function openConfirm() {
    setDeleteError(null);
    setIsConfirmOpen(true);
  }

  function closeConfirm() {
    if (!isDeleting) {
      setIsConfirmOpen(false);
    }
  }

  async function confirmDelete(eventId: string) {
    if (!authToken) {
      setDeleteError("Sign in to delete events.");
      return;
    }

    setDeleteError(null);
    setIsDeleting(true);

    try {
      await deleteEvent(authToken, eventId);
      setIsConfirmOpen(false);
      onDeleted("deleted");
    } catch (error) {
      if (isApiErrorCode(error, "EVENT_NOT_FOUND")) {
        setIsConfirmOpen(false);
        onDeleted("not-found");
        return;
      }

      setDeleteError(getApiErrorMessage(error, "Unable to delete event. Please try again."));
    } finally {
      setIsDeleting(false);
    }
  }

  return { isConfirmOpen, isDeleting, deleteError, openConfirm, closeConfirm, confirmDelete };
}
