"use client";

import { useState } from "react";
import type { PlaceSearchResult } from "../../lib/api";
import { MapPinIcon } from "../components/icons";
import { PlaceSearchForm } from "../components/PlaceSearchForm";
import type { Coordinates } from "./mapViewTypes";
import type { DraftPinState } from "./useDraftPinState";

type DraftPlaceFieldProps = {
  draft: DraftPinState;
  onPlaceSelect: (place: PlaceSearchResult) => void;
};

const PLACE_SEARCH_PROPS = {
  inputId: "event-panel-place-search",
  inputLabel: "Search place in event form",
  resultsLabel: "Event form place search results",
  placeholder: "City, address, or landmark...",
  submitLabel: "Go",
};

function formatDraftPlace(draft: DraftPinState, position: Coordinates): string {
  if (draft.isResolvingAddress) return "Resolving address...";
  return draft.draftAddress ?? `Pin at ${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`;
}

/**
 * Before a pin exists the place search is the way in. Once there is a pin the
 * search folds into the pin's address, with "Change" to bring it back.
 */
export function DraftPlaceField({ draft, onPlaceSelect }: DraftPlaceFieldProps) {
  const { draftPosition } = draft;
  // Tied to the pin it was opened for, so moving the pin folds the search away again.
  const [changingPlaceFor, setChangingPlaceFor] = useState<Coordinates | null>(null);
  const isChangingPlace = draftPosition !== null && changingPlaceFor === draftPosition;

  if (!draftPosition) {
    return (
      <>
        <p className="mt-1 text-sm text-slate-600">Tap the map or search a place to start.</p>
        <PlaceSearchForm key="idle" className="mt-3" onSelect={onPlaceSelect} {...PLACE_SEARCH_PROPS} />
      </>
    );
  }

  return (
    <div className="mt-2">
      <div className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-muted)] py-1.5 pl-3 pr-1">
        <MapPinIcon className="mt-1 h-4 w-4 shrink-0 text-[color:var(--accent-primary)]" />
        <p className="line-clamp-2 min-w-0 flex-1 py-0.5 text-sm text-slate-700" title={draft.draftAddress ?? undefined}>
          {formatDraftPlace(draft, draftPosition)}
        </p>
        <button
          type="button"
          onClick={() => setChangingPlaceFor(isChangingPlace ? null : draftPosition)}
          aria-expanded={isChangingPlace}
          aria-controls={isChangingPlace ? "event-panel-place-search-area" : undefined}
          aria-label={isChangingPlace ? "Cancel place change" : "Change place"}
          className="shrink-0 rounded-[var(--radius-md)] px-2 py-0.5 text-sm font-medium text-[color:var(--accent-weak-text)] transition hover:bg-[color:var(--paper-surface)] pointer-coarse:min-h-11"
        >
          {isChangingPlace ? "Cancel" : "Change"}
        </button>
      </div>

      {isChangingPlace && (
        <div id="event-panel-place-search-area" className="mt-2">
          <PlaceSearchForm
            key="draft"
            autoFocus
            onSelect={(place) => {
              setChangingPlaceFor(null);
              onPlaceSelect(place);
            }}
            {...PLACE_SEARCH_PROPS}
          />
          <p className="mt-1 text-xs text-slate-500">Or tap the map to move the pin.</p>
        </div>
      )}
    </div>
  );
}
