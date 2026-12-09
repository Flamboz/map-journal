"use client";

import type { PlaceSearchResult } from "../../lib/api";
import { usePlaceSearch } from "./usePlaceSearch";

type PlaceSearchFormProps = {
  inputId: string;
  inputLabel: string;
  resultsLabel: string;
  placeholder: string;
  submitLabel: string;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
  onSelect: (place: PlaceSearchResult) => void;
};

export function PlaceSearchForm({
  inputId,
  inputLabel,
  resultsLabel,
  placeholder,
  submitLabel,
  disabled = false,
  autoFocus = false,
  className,
  onSelect,
}: PlaceSearchFormProps) {
  const placeSearch = usePlaceSearch();

  return (
    <div className={className}>
      <form className="relative" onSubmit={placeSearch.search}>
        <div className="flex gap-2">
          <input
            id={inputId}
            type="text"
            value={placeSearch.query}
            onChange={(changeEvent) => placeSearch.changeQuery(changeEvent.target.value)}
            placeholder={placeholder}
            aria-label={inputLabel}
            autoFocus={autoFocus}
            disabled={disabled}
            className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-sm text-slate-900"
          />
          <button
            type="submit"
            disabled={disabled || placeSearch.isSearching}
            className="rounded-[var(--radius-md)] bg-[color:var(--topbar-bg)] px-4 py-2 text-sm font-semibold text-[color:var(--topbar-text)] transition hover:translate-y-[-1px] hover:bg-[color:var(--topbar-ctrl-hover)] disabled:opacity-60 pointer-coarse:min-h-11"
          >
            {placeSearch.isSearching ? "..." : submitLabel}
          </button>
        </div>

        {placeSearch.results.length > 0 && (
          <ul
            className="absolute left-0 right-0 z-20 mt-2 max-h-44 space-y-2 overflow-y-auto rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] p-2 shadow-[var(--shadow-soft)]"
            aria-label={resultsLabel}
          >
            {placeSearch.results.map((place, placeIndex) => (
              <li key={`${place.displayName}-${place.lat}-${place.lng}-${placeIndex}`}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(place);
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
      </form>

      {placeSearch.message && <p className="mt-2 text-sm text-red-600">{placeSearch.message}</p>}
    </div>
  );
}
