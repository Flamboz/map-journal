"use client";

import type { PlaceSearchResult } from "../../../lib/api";
import { PlaceSearchForm } from "../../components/PlaceSearchForm";

type EventLocationFieldProps = {
  currentLocation: string;
  pendingPlace: PlaceSearchResult | null;
  disabled: boolean;
  onPlaceSelect: (place: PlaceSearchResult) => void;
  onUndo: () => void;
};

export default function EventLocationField({
  currentLocation,
  pendingPlace,
  disabled,
  onPlaceSelect,
  onUndo,
}: EventLocationFieldProps) {
  return (
    <section className="space-y-3 rounded-lg border border-gray-200 bg-white p-5" aria-labelledby="event-location-heading">
      <h2 id="event-location-heading" className="text-sm font-semibold text-slate-800">
        Location
      </h2>

      {pendingPlace ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
          <span>
            Moving to <strong className="font-semibold text-slate-900">{pendingPlace.displayName}</strong> when you save.
          </span>
          <button
            type="button"
            onClick={onUndo}
            disabled={disabled}
            className="font-semibold text-[color:var(--link)] hover:text-[color:var(--link-hover)] pointer-coarse:min-h-11"
          >
            Keep current location
          </button>
        </div>
      ) : (
        <p className="text-sm text-slate-700">{currentLocation}</p>
      )}

      <PlaceSearchForm
        inputId="event-location-search"
        inputLabel="Search a new location"
        resultsLabel="Location search results"
        placeholder="Move to a city, address, or landmark..."
        submitLabel="Search"
        disabled={disabled}
        onSelect={onPlaceSelect}
      />
    </section>
  );
}
