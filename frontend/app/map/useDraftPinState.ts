import { useEffect, useState } from "react";
import { createEvent, fetchReverseGeocodeAddress, type MapEvent, type PlaceSearchResult, uploadEventPhotos } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api/errors";
import type { EventFormState } from "../../lib/eventForm";
import { formatShortAddress } from "./mapViewHelpers";
import type { Coordinates, DraftSaveStatus } from "./mapViewTypes";

type UseDraftPinStateArgs = {
  authToken: string | null;
  onEventSaved: (event: MapEvent) => void;
  onSaveCompleted?: (event: MapEvent) => void;
  onDraftOpened?: () => void;
};

export type DraftPinState = {
  draftPosition: Coordinates | null;
  draftAddress: string | null;
  isResolvingAddress: boolean;
  saveError: string | null;
  isSaving: boolean;
  saveStatus: DraftSaveStatus | null;
  hasCreatedEvent: boolean;
  openDraftFromMapClick: (coords: Coordinates) => void;
  openDraftFromPlace: (place: PlaceSearchResult) => void;
  resetDraftState: () => void;
  saveDraftEvent: (formState: EventFormState) => Promise<void>;
};

export function useDraftPinState({
  authToken,
  onEventSaved,
  onSaveCompleted,
  onDraftOpened,
}: UseDraftPinStateArgs): DraftPinState {
  const [draftPosition, setDraftPosition] = useState<Coordinates | null>(null);
  const [draftAddress, setDraftAddress] = useState<string | null>(null);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<DraftSaveStatus | null>(null);
  const [createdEventId, setCreatedEventId] = useState<string | null>(null);

  function resetDraftState() {
    setDraftPosition(null);
    setDraftAddress(null);
    setIsResolvingAddress(false);
    setSaveError(null);
    setSaveStatus(null);
    setCreatedEventId(null);
  }

  function openDraftFromMapClick(coords: Coordinates) {
    onDraftOpened?.();
    setDraftPosition(coords);
    setDraftAddress(null);
    setSaveError(null);
    setSaveStatus(null);
    setCreatedEventId(null);
  }

  function openDraftFromPlace(place: PlaceSearchResult) {
    onDraftOpened?.();
    setDraftPosition({ lat: place.lat, lng: place.lng });
    setDraftAddress(place.displayName);
    setSaveError(null);
    setSaveStatus(null);
    setCreatedEventId(null);
  }

  async function saveDraftEvent(formState: EventFormState) {
    if (!authToken || !draftPosition || isSaving || createdEventId) {
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    setSaveStatus({ phase: "creating", totalFiles: formState.photos.length });
    let createdEvent: MapEvent | null = null;

    try {
      createdEvent = await createEvent(authToken, {
        name: formState.name.trim(),
        startDate: formState.startDate,
        endDate: formState.endDate || undefined,
        description: formState.description.trim() || undefined,
        rating: formState.rating ?? undefined,
        labels: formState.labels,
        visitCompany: formState.visitCompany,
        lat: draftPosition.lat,
        lng: draftPosition.lng,
        visibility: formState.visibility,
        sharedWithEmails: formState.sharedWithEmails,
      });

      setCreatedEventId(createdEvent.id);
      onEventSaved(createdEvent);

      if (formState.photos.length === 0) {
        onSaveCompleted?.(createdEvent);
        resetDraftState();
        return;
      }

      const totalFiles = formState.photos.length;
      const savedEvent = createdEvent;
      let uploadedPhotos = createdEvent.photos;
      const failedUploads: string[] = [];

      for (const [fileIndex, file] of formState.photos.entries()) {
        const completedFiles = fileIndex;
        const currentFileName = file.name || `Attachment ${fileIndex + 1}`;

        setSaveStatus({
          phase: "uploading",
          totalFiles,
          completedFiles,
          currentFileName,
          progressPercent: Math.round((completedFiles / totalFiles) * 100),
        });

        try {
          const nextPhotos = await uploadEventPhotos(authToken, savedEvent.id, [file], ({ loaded, total }) => {
            const currentFileProgress = total > 0 ? loaded / total : 0;
            const overallProgress = ((completedFiles + currentFileProgress) / totalFiles) * 100;

            setSaveStatus({
              phase: "uploading",
              totalFiles,
              completedFiles,
              currentFileName,
              progressPercent: Math.max(0, Math.min(100, Math.round(overallProgress))),
            });
          });

          uploadedPhotos = [...uploadedPhotos, ...nextPhotos];
          onEventSaved({ ...savedEvent, photos: uploadedPhotos });
        } catch (uploadError) {
          failedUploads.push(`${currentFileName} couldn't be uploaded: ${getApiErrorMessage(uploadError, "The upload failed.")}`);
        }
      }

      if (failedUploads.length > 0) {
        setSaveStatus(null);
        setSaveError(
          `Event created, but ${failedUploads.join(" ")} You can add attachments later from the event page.`,
        );
        return;
      }

      onSaveCompleted?.({ ...savedEvent, photos: uploadedPhotos });
      resetDraftState();
    } catch (error) {
      setSaveStatus(null);
      setSaveError(getApiErrorMessage(error, "Unable to save event. Please try again."));
    } finally {
      setIsSaving(false);
    }
  }

  useEffect(() => {
    if (!draftPosition || !authToken) {
      setDraftAddress(null);
      setIsResolvingAddress(false);
      return;
    }

    const position = draftPosition;
    const token = authToken;
    const abortController = new AbortController();

    async function resolveAddress() {
      setIsResolvingAddress(true);

      try {
        const address = await fetchReverseGeocodeAddress(token, position.lat, position.lng);
        if (abortController.signal.aborted) {
          return;
        }

        setDraftAddress(formatShortAddress(address));
      } catch {
        if (!abortController.signal.aborted) {
          setDraftAddress(null);
        }
      } finally {
        if (!abortController.signal.aborted) {
          setIsResolvingAddress(false);
        }
      }
    }

    void resolveAddress();

    return () => {
      abortController.abort();
    };
  }, [draftPosition, authToken]);

  return {
    draftPosition,
    draftAddress,
    isResolvingAddress,
    saveError,
    isSaving,
    saveStatus,
    hasCreatedEvent: createdEventId !== null,
    openDraftFromMapClick,
    openDraftFromPlace,
    resetDraftState,
    saveDraftEvent,
  };
}
