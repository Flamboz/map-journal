"use client";

import { useEffect, useRef, useState } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import type { PlaceSearchResult } from "../../lib/api";
import type { EventFormState } from "../../lib/eventForm";
import {
  EventDateRangeFields,
  EventDescriptionField,
  EventLabelsField,
  EventNameField,
  EventRatingField,
  EventVisitCompanyField,
} from "../components/EventFormFields";
import { DiscardChangesPrompt } from "../components/DiscardChangesPrompt";
import { EventVisibilityFields } from "../components/EventVisibilityFields";
import { PlaceSearchForm } from "../components/PlaceSearchForm";
import { useUnsavedChangesWarning } from "../components/useUnsavedChangesWarning";
import { AttachmentGrid } from "./AttachmentGrid";
import type { Coordinates } from "./mapViewTypes";
import type { DraftPinState } from "./useDraftPinState";
import { getNewDraftValues } from "./useEventDraftForm";

type EventDraftFormProps = {
  draft: DraftPinState;
  form: UseFormReturn<EventFormState>;
  labelOptions: string[];
  visitCompanyOptions: string[];
  onCancel: () => void;
  onPlaceSelect: (place: PlaceSearchResult) => void;
};

export function EventDraftForm({
  draft,
  form,
  labelOptions,
  visitCompanyOptions,
  onCancel,
  onPlaceSelect,
}: EventDraftFormProps) {
  const { reset, control } = form;
  const photos = useWatch({ control, name: "photos" });
  const { draftPosition, isSaving, saveStatus, hasCreatedEvent } = draft;
  const [discardPromptPosition, setDiscardPromptPosition] = useState<Coordinates | null>(null);
  const isConfirmingDiscard = discardPromptPosition !== null && discardPromptPosition === draftPosition;
  const hasUnsavedChanges = form.formState.isDirty && draftPosition !== null && !hasCreatedEvent;

  useUnsavedChangesWarning(hasUnsavedChanges);

  const previousDraftPositionRef = useRef(draftPosition);
  useEffect(() => {
    const hadDraft = previousDraftPositionRef.current !== null;
    const hasDraft = draftPosition !== null;
    if (hadDraft !== hasDraft) {
      reset(getNewDraftValues());
    }

    previousDraftPositionRef.current = draftPosition;
  }, [draftPosition, reset]);

  function discardDraft() {
    setDiscardPromptPosition(null);
    reset(getNewDraftValues());
    onCancel();
  }

  function handleCancel() {
    if (hasUnsavedChanges) {
      setDiscardPromptPosition(draftPosition);
      return;
    }

    discardDraft();
  }

  const saveButtonLabel = saveStatus?.phase === "uploading" ? "Uploading..." : isSaving ? "Creating..." : "Save Event";
  const submit = form.handleSubmit(draft.saveDraftEvent);

  return (
    <section className="paper-card relative flex flex-col p-4 lg:h-full lg:min-h-0 lg:overflow-y-auto">
      <h2 className="text-2xl text-slate-900 max-lg:pr-12">New Event</h2>
      <p className="mt-2 inline-flex max-w-full items-center rounded-full border border-[color:var(--border-soft)] bg-[color:var(--paper-muted)] px-3 py-1 text-sm text-slate-700">
        {draftPosition
          ? draft.isResolvingAddress
            ? "Resolving address..."
            : draft.draftAddress ?? `Pin at ${draftPosition.lat.toFixed(5)}, ${draftPosition.lng.toFixed(5)}`
          : "Click on the map or search a place to start."}
      </p>

      <PlaceSearchForm
        key={draftPosition ? "draft" : "idle"}
        className="mt-3"
        inputId="event-panel-place-search"
        inputLabel="Search place in event form"
        resultsLabel="Event form place search results"
        placeholder="City, address, or landmark..."
        submitLabel="Go"
        onSelect={onPlaceSelect}
      />

      {draftPosition && (
        <form className="mt-3 space-y-3" onSubmit={submit}>
          <EventNameField form={form} />
          <EventDateRangeFields form={form} />
          <EventDescriptionField form={form} />
          <EventRatingField form={form} />
          <EventLabelsField form={form} labelOptions={labelOptions} />
          <EventVisitCompanyField form={form} visitCompanyOptions={visitCompanyOptions} />
          <EventVisibilityFields form={form} disabled={isSaving} />

          <div>
            <p className="mb-1 text-sm font-semibold text-slate-800">Attachments (photos and videos)</p>
            <AttachmentGrid
              files={photos}
              onChange={(nextPhotos) => form.setValue("photos", nextPhotos, { shouldDirty: true })}
            />
          </div>
        </form>
      )}

      {draft.saveError && <p className="mt-3 text-sm text-red-600">{draft.saveError}</p>}

      {saveStatus && (
        <div className="mt-3 rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] p-3">
          <p className="text-sm font-medium text-slate-800">
            {saveStatus.phase === "creating"
              ? "Creating event..."
              : `Uploading attachments ${saveStatus.completedFiles + 1}/${saveStatus.totalFiles}: ${saveStatus.currentFileName}`}
          </p>
          {saveStatus.phase === "uploading" && (
            <>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[color:var(--paper-muted)]">
                <div
                  className="h-full rounded-full bg-[color:var(--accent-primary)] transition-[width]"
                  style={{ width: `${saveStatus.progressPercent}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-600">{saveStatus.progressPercent}% complete</p>
            </>
          )}
        </div>
      )}

      {draftPosition && isConfirmingDiscard && (
        <div className="sticky -bottom-4 -mx-4 -mb-4 mt-4 rounded-b-[var(--radius-lg)] border-t border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-4 py-3">
          <DiscardChangesPrompt
            message="Discard this draft?"
            onKeepEditing={() => setDiscardPromptPosition(null)}
            onDiscard={discardDraft}
          />
        </div>
      )}

      {draftPosition && !isConfirmingDiscard && (
        <div className="sticky -bottom-4 -mx-4 -mb-4 mt-4 flex justify-end gap-2 rounded-b-[var(--radius-lg)] border-t border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-4 py-3">
          <button
            type="button"
            onClick={handleCancel}
            className="rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-[color:var(--paper-muted)] pointer-coarse:min-h-11"
            disabled={isSaving}
          >
            {hasCreatedEvent ? "Close" : "Cancel"}
          </button>
          <button
            type="button"
            onClick={submit}
            className="rounded-[var(--radius-md)] bg-[color:var(--accent-primary)] px-6 py-2 text-sm font-semibold text-white transition hover:translate-y-[-1px] hover:bg-[color:var(--accent-primary-strong)] hover:shadow-[0_10px_24px_rgba(180,72,42,0.35)] disabled:opacity-60 pointer-coarse:min-h-11"
            disabled={isSaving || hasCreatedEvent}
          >
            {saveButtonLabel}
          </button>
        </div>
      )}
    </section>
  );
}
