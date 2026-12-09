"use client";

import { Button, ButtonVariant } from "../../components/Button";
import { type ReactNode, useEffect, useReducer, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fetchEventById, type MapEvent, type PlaceSearchResult } from "../../../lib/api";
import { type EventFormState, eventFormSchema, eventToFormState } from "../../../lib/eventForm";
import { scrollToTop } from "../../../lib/scrollToTop";
import { useAuthSession } from "../../../lib/useAuthSession";
import { useDeleteEvent } from "../../components/useDeleteEvent";
import { useEventFieldOptions } from "../../components/useEventFieldOptions";
import { useRefreshWhenStale } from "../../components/useRefreshWhenStale";
import { useUnsavedChangesWarning } from "../../components/useUnsavedChangesWarning";
import DeleteEventConfirmationModal from "../../components/DeleteEventConfirmationModal";
import { formatEventDateRange } from "../../../lib/dates";
import EventDetailsEditForm from "./EventDetailsEditForm";
import EventDetailsReadOnlyView from "./EventDetailsReadOnlyView";
import EventLocationField from "./EventLocationField";
import EventPhotosCarousel from "./EventPhotosCarousel";
import { createInitialEventDetailsState, eventDetailsReducer } from "./eventDetailsReducer";
import { formatEventLocation } from "./eventLocation";
import { useEventDetailsMutations } from "./useEventDetailsMutations";

type EventDetailsClientProps = {
  initialEvent: MapEvent;
  pinNavigation: ReactNode;
  mediaPlaceholder: ReactNode;
};

function subscribeToNothing() {
  return () => undefined;
}

const MISSING_EVENT_URL = "/?error=event-not-found";

function getUrlWithoutEditParam(pathname: string, searchParams: URLSearchParams | null): string {
  const nextParams = new URLSearchParams(searchParams?.toString());
  nextParams.delete("edit");
  const nextQuery = nextParams.toString();
  return nextQuery ? `${pathname}?${nextQuery}` : pathname;
}

export default function EventDetailsClient({ initialEvent, pinNavigation, mediaPlaceholder }: EventDetailsClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authToken } = useAuthSession();
  const [state, dispatch] = useReducer(eventDetailsReducer, initialEvent, createInitialEventDetailsState);
  const isHydrated = useSyncExternalStore(subscribeToNothing, () => true, () => false);
  const { labelOptions, visitCompanyOptions } = useEventFieldOptions();
  const form = useForm<EventFormState>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: eventToFormState(initialEvent),
  });
  const { reset } = form;
  const [pendingPlace, setPendingPlace] = useState<PlaceSearchResult | null>(null);
  const canEdit = state.event.accessLevel === "owner";
  const isEditRequested = searchParams?.get("edit") === "true";
  const hasPhotoChanges =
    state.draftPhotos.map((photo) => photo.id).join() !== state.event.photos.map((photo) => photo.id).join();
  const hasUnsavedChanges = state.isEditing && (form.formState.isDirty || pendingPlace !== null || hasPhotoChanges);


  useRefreshWhenStale(() => {
    if (!authToken || state.isEditing) {
      return;
    }

    fetchEventById(state.event.id, authToken)
      .then((freshEvent) => dispatch({ type: "REFRESH_EVENT", payload: freshEvent }))
      .catch(() => undefined);
  });

  const deletion = useDeleteEvent((outcome) => {
    if (outcome === "not-found") {
      router.replace(MISSING_EVENT_URL);
      return;
    }

    router.push("/");
    router.refresh();
  });

  function clearEditSearchParam() {
    if (isEditRequested) {
      router.replace(getUrlWithoutEditParam(pathname, searchParams), { scroll: false });
    }
  }

  function startEditing() {
    dispatch({ type: "START_EDIT" });
    reset(eventToFormState(state.event));
    scrollToTop();
  }

  useEffect(() => {
    if (!canEdit || state.isEditing || !isEditRequested) {
      return;
    }

    dispatch({ type: "START_EDIT" });
    reset(eventToFormState(state.event));
    scrollToTop();
    router.replace(getUrlWithoutEditParam(pathname, searchParams), { scroll: false });
  }, [canEdit, isEditRequested, pathname, reset, router, searchParams, state.event, state.isEditing]);

  const mutations = useEventDetailsMutations({
    authToken,
    state,
    dispatch,
    reset,
    pendingLocation: pendingPlace,
    onMissingEvent: () => router.replace(MISSING_EVENT_URL),
    onCancelSuccess: () => {
      setPendingPlace(null);
      clearEditSearchParam();
    },
    onSaveSuccess: () => {
      setPendingPlace(null);
      scrollToTop();
    },
  });

  useUnsavedChangesWarning(hasUnsavedChanges, mutations.discardUploadedPhotos);

  const isBusy = state.isPhotoActionRunning || state.isSaving;

  return (
    <>
      {!state.isEditing && (
        <div className="space-y-6">
          {state.event.lat === initialEvent.lat && state.event.lng === initialEvent.lng && pinNavigation}
          {/* Like the event cards, photos come first and an event without photos simply has none. */}
          {!isHydrated
            ? mediaPlaceholder
            : state.event.photos.length > 0 && <EventPhotosCarousel photos={state.event.photos} eventName={state.event.name} />}
          <EventDetailsReadOnlyView
            event={state.event}
            dateText={formatEventDateRange(state.event.startDate, state.event.endDate)}
          />
          {!canEdit && (
            <p className="rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-muted)] p-4 text-sm text-slate-700">
              This event is shared with you. You can view it here, but edits, deletes, and attachment changes are disabled.
            </p>
          )}
          {canEdit && (
            <div className="flex flex-col gap-2 sm:flex-row-reverse sm:items-center sm:justify-between">
              {/* Phones: full-width Edit with Delete below it; wider screens: Delete left, Edit right. */}
              <Button
                variant={ButtonVariant.Primary}
                onClick={startEditing}
                disabled={deletion.isDeleting}
                className="w-full sm:w-auto"
              >
                Edit event
              </Button>

              <Button
                variant={ButtonVariant.DangerQuiet}
                onClick={deletion.openConfirm}
                disabled={deletion.isDeleting}
                className="sm:-ml-4"
              >
                {deletion.isDeleting ? "Deleting..." : "Delete event"}
              </Button>
            </div>
          )}
        </div>
      )}

      <section className="space-y-6">
        {state.isEditing && canEdit && (
          <>
            <EventPhotosCarousel
              photos={state.draftPhotos}
              eventName={state.event.name}
              isUpdatingPhotos={isBusy}
              onAddPhotos={mutations.addPhotos}
              onDeletePhoto={mutations.stagePhotoDeletion}
              onSetPreviewPhoto={mutations.stagePreviewPhoto}
            />

            <EventLocationField
              currentLocation={formatEventLocation(state.event)}
              pendingPlace={pendingPlace}
              disabled={isBusy}
              onPlaceSelect={setPendingPlace}
              onUndo={() => setPendingPlace(null)}
            />

            <EventDetailsEditForm
              form={form}
              labelOptions={labelOptions}
              visitCompanyOptions={visitCompanyOptions}
              saveError={state.saveError}
              isBusy={isBusy}
              isSaving={state.isSaving}
              hasUnsavedChanges={hasUnsavedChanges}
              onCancel={() => void mutations.cancelEditing()}
              onSubmit={form.handleSubmit(mutations.saveChanges)}
            />
          </>
        )}

        {deletion.isConfirmOpen && (
          <DeleteEventConfirmationModal
            isDeletingEvent={deletion.isDeleting}
            errorMessage={deletion.deleteError}
            onCancel={deletion.closeConfirm}
            onConfirm={() => void deletion.confirmDelete(state.event.id)}
          />
        )}
      </section>
    </>
  );
}
