"use client";

import { type ReactNode, useEffect, useReducer, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { MapEvent } from "../../../lib/api";
import { type EventFormState, eventFormSchema, eventToFormState } from "../../../lib/eventForm";
import { scrollToTop } from "../../../lib/scrollToTop";
import { useAuthSession } from "../../../lib/useAuthSession";
import { useDeleteEvent } from "../../components/useDeleteEvent";
import { useEventFieldOptions } from "../../components/useEventFieldOptions";
import DeleteEventConfirmationModal from "../../components/DeleteEventConfirmationModal";
import EventDetailsEditForm from "./EventDetailsEditForm";
import EventPhotosCarousel from "./EventPhotosCarousel";
import { createInitialEventDetailsState, eventDetailsReducer } from "./eventDetailsReducer";
import { useEventDetailsMutations } from "./useEventDetailsMutations";

type EventDetailsClientProps = {
  initialEvent: MapEvent;
  readOnlyView: ReactNode;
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

export default function EventDetailsClient({ initialEvent, readOnlyView, mediaPlaceholder }: EventDetailsClientProps) {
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
  const canEdit = state.event.accessLevel === "owner";
  const isEditRequested = searchParams?.get("edit") === "true";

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
    onMissingEvent: () => router.replace(MISSING_EVENT_URL),
    onCancelSuccess: clearEditSearchParam,
    onSaveSuccess: () => scrollToTop(),
  });

  const isBusy = state.isPhotoActionRunning || state.isSaving;

  return (
    <>
      {!state.isEditing && readOnlyView}
      {!isHydrated && mediaPlaceholder}

      <section className="space-y-6">
        {!state.isEditing && (
          <>
            <EventPhotosCarousel photos={state.event.photos} eventName={state.event.name} />

            {canEdit && (
              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={deletion.openConfirm}
                  disabled={deletion.isDeleting}
                  className="rounded-lg border border-red-200 bg-white px-4 py-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deletion.isDeleting ? "Deleting..." : "Delete event"}
                </button>

                <button
                  type="button"
                  onClick={startEditing}
                  disabled={deletion.isDeleting}
                  className="rounded-full bg-slate-900 px-6 py-3 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Edit event
                </button>
              </div>
            )}
          </>
        )}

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

            <EventDetailsEditForm
              form={form}
              labelOptions={labelOptions}
              visitCompanyOptions={visitCompanyOptions}
              saveError={state.saveError}
              isBusy={isBusy}
              isSaving={state.isSaving}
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
