import type { Dispatch } from "react";
import type { UseFormReset } from "react-hook-form";
import { deleteEventPhoto, type MapEvent, updateEvent, uploadEventPhotos } from "../../../lib/api";
import { getApiErrorMessage, isApiErrorCode } from "../../../lib/api/errors";
import { type EventFormState, eventToFormState } from "../../../lib/eventForm";
import type { EventDetailsAction, EventDetailsState } from "./eventDetailsReducer";

type UseEventDetailsMutationsArgs = {
  authToken: string | null;
  state: EventDetailsState;
  dispatch: Dispatch<EventDetailsAction>;
  reset: UseFormReset<EventFormState>;
  onMissingEvent: () => void;
  onCancelSuccess: () => void;
  onSaveSuccess: (event: MapEvent) => void;
};

const ATTACHMENT_ERROR_MESSAGE = "Unable to update attachments. Please try again.";
const SAVE_ERROR_MESSAGE = "Unable to save event. Please try again.";
const SIGNED_OUT_MESSAGE = "Sign in again to save changes.";

export function useEventDetailsMutations({
  authToken,
  state,
  dispatch,
  reset,
  onMissingEvent,
  onCancelSuccess,
  onSaveSuccess,
}: UseEventDetailsMutationsArgs) {
  async function runPhotoAction(action: (token: string) => Promise<void>) {
    if (!authToken) {
      dispatch({ type: "SET_SAVE_ERROR", payload: SIGNED_OUT_MESSAGE });
      return;
    }

    dispatch({ type: "SET_SAVE_ERROR", payload: null });
    dispatch({ type: "SET_PHOTO_ACTION_RUNNING", payload: true });

    try {
      await action(authToken);
    } catch (error) {
      if (isApiErrorCode(error, "EVENT_NOT_FOUND")) {
        onMissingEvent();
        return;
      }

      dispatch({ type: "SET_SAVE_ERROR", payload: getApiErrorMessage(error, ATTACHMENT_ERROR_MESSAGE) });
    } finally {
      dispatch({ type: "SET_PHOTO_ACTION_RUNNING", payload: false });
    }
  }

  async function cancelEditing() {
    await runPhotoAction(async (token) => {
      for (const photoId of state.uploadedPhotoIds) {
        await deleteEventPhoto(token, state.event.id, photoId);
      }

      dispatch({ type: "CANCEL_EDIT" });
      reset(eventToFormState(state.event));
      onCancelSuccess();
    });
  }

  async function saveChanges(values: EventFormState) {
    if (!authToken) {
      dispatch({ type: "SET_SAVE_ERROR", payload: SIGNED_OUT_MESSAGE });
      return;
    }

    dispatch({ type: "SET_SAVE_ERROR", payload: null });
    dispatch({ type: "SET_SAVING", payload: true });

    try {
      const stagedPreviewId = state.draftPhotos[0]?.id;
      const savedPreviewId = state.event.photos[0]?.id;

      const updatedEvent = await updateEvent(authToken, {
        eventId: state.event.id,
        name: values.name.trim(),
        startDate: values.startDate,
        endDate: values.endDate || undefined,
        description: values.description.trim(),
        rating: values.rating,
        labels: values.labels,
        visitCompany: values.visitCompany,
        visibility: values.visibility,
        sharedWithEmails: values.sharedWithEmails,
        photoIdsToDelete: state.photosToDelete,
        previewPhotoId: stagedPreviewId !== savedPreviewId ? stagedPreviewId : undefined,
      });

      dispatch({ type: "SAVE_SUCCESS", payload: updatedEvent });
      reset(eventToFormState(updatedEvent));
      onSaveSuccess(updatedEvent);
    } catch (error) {
      if (isApiErrorCode(error, "EVENT_NOT_FOUND")) {
        onMissingEvent();
        return;
      }

      dispatch({ type: "SET_SAVE_ERROR", payload: getApiErrorMessage(error, SAVE_ERROR_MESSAGE) });
    } finally {
      dispatch({ type: "SET_SAVING", payload: false });
    }
  }

  async function addPhotos(files: File[]) {
    if (files.length === 0) {
      return;
    }

    await runPhotoAction(async (token) => {
      const photos = await uploadEventPhotos(token, state.event.id, files);
      dispatch({ type: "ADD_UPLOADED_PHOTOS", payload: photos });
    });
  }

  function stagePhotoDeletion(photoId: string) {
    dispatch({ type: "MARK_PHOTO_FOR_DELETION", payload: photoId });
  }

  function stagePreviewPhoto(photoId: string) {
    dispatch({ type: "MARK_PHOTO_AS_PREVIEW", payload: photoId });
  }

  return { cancelEditing, saveChanges, addPhotos, stagePhotoDeletion, stagePreviewPhoto };
}
