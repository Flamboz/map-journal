"use client";

import { useEffect, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { PlaceSearchResult } from "../../lib/api";
import { getTodayIsoDate } from "../../lib/dates";
import { EMPTY_FORM_STATE, type EventFormState, eventFormSchema } from "../../lib/eventForm";
import {
  EventDateRangeFields,
  EventDescriptionField,
  EventLabelsField,
  EventNameField,
  EventRatingField,
  EventVisitCompanyField,
} from "../components/EventFormFields";
import { EventVisibilityFields } from "../components/EventVisibilityFields";
import { AttachmentGrid } from "./AttachmentGrid";
import type { DraftPinState } from "./useDraftPinState";
import { usePlaceSearch } from "./usePlaceSearch";

type EventDraftFormProps = {
  draft: DraftPinState;
  labelOptions: string[];
  visitCompanyOptions: string[];
  onCancel: () => void;
  onPlaceSelect: (place: PlaceSearchResult) => void;
};

function getNewDraftValues(): EventFormState {
  return { ...EMPTY_FORM_STATE, startDate: getTodayIsoDate() };
}

export function EventDraftForm({ draft, labelOptions, visitCompanyOptions, onCancel, onPlaceSelect }: EventDraftFormProps) {
  const placeSearch = usePlaceSearch();
  const form = useForm<EventFormState>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: getNewDraftValues(),
  });
  const { reset, control } = form;
  const photos = useWatch({ control, name: "photos" });
  const { clear: clearPlaceSearch } = placeSearch;
  const { draftPosition, isSaving, saveStatus, hasCreatedEvent } = draft;

  const previousDraftPositionRef = useRef(draftPosition);
  useEffect(() => {
    if (!previousDraftPositionRef.current && draftPosition) {
      reset(getNewDraftValues());
      clearPlaceSearch();
    }

    previousDraftPositionRef.current = draftPosition;
  }, [clearPlaceSearch, draftPosition, reset]);

  function handleCancel() {
    reset(getNewDraftValues());
    onCancel();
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

      <form className="mt-3" onSubmit={placeSearch.search}>
        <div className="relative">
          <div className="flex gap-2">
            <input
              id="event-panel-place-search"
              name="event-panel-place-search"
              type="text"
              value={placeSearch.query}
              onChange={(changeEvent) => placeSearch.changeQuery(changeEvent.target.value)}
              placeholder="City, address, or landmark..."
              className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-sm text-slate-900"
              aria-label="Search place in event form"
            />
            <button
              type="submit"
              className="rounded-[var(--radius-md)] bg-[color:var(--topbar-bg)] px-4 py-2 text-sm font-semibold text-[color:var(--topbar-text)] transition hover:translate-y-[-1px] hover:bg-[color:var(--topbar-ctrl-hover)] disabled:opacity-60 pointer-coarse:min-h-11"
              disabled={placeSearch.isSearching}
            >
              {placeSearch.isSearching ? "..." : "Go"}
            </button>
          </div>

          {placeSearch.results.length > 0 && (
            <ul
              className="absolute left-0 right-0 z-20 mt-2 max-h-44 space-y-2 overflow-y-auto rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] p-2 shadow-[var(--shadow-soft)]"
              aria-label="Event form place search results"
            >
              {placeSearch.results.map((place, placeIndex) => (
                <li key={`${place.displayName}-${place.lat}-${place.lng}-${placeIndex}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onPlaceSelect(place);
                      placeSearch.clearResults();
                    }}
                    className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-left text-sm text-slate-900 transition hover:bg-[color:var(--paper-muted)]"
                  >
                    {place.displayName}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </form>

      {placeSearch.message && <p className="mt-2 text-sm text-red-600">{placeSearch.message}</p>}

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

      {draftPosition && (
        <div className="mt-4 flex justify-end gap-2 border-t border-[color:var(--border-soft)] pt-3">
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
