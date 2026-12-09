"use client";

import { useId, useState } from "react";
import type { EventSearchFilters, MapEvent } from "../../lib/api";
import { formatEventDateRange } from "../../lib/dates";
import { EventAccessBadge } from "../components/EventAccessBadge";
import { ActiveFilterChips, getActiveFilters } from "./ActiveFilterChips";
import { EventFilterFields } from "./EventFilterFields";
import { type EventFilterValues, hasActiveSearchFilters, toFilterValues, toSearchFilters } from "./eventSearchFilters";
import { useLiveEventSearch } from "./useLiveEventSearch";

type EventSearchFilterPanelProps = {
  labelOptions: string[];
  visitCompanyOptions: string[];
  results: MapEvent[];
  initialFilters: EventSearchFilters;
  shouldRunInitialSearch: boolean;
  isFiltered: boolean;
  hasLoadError: boolean;
  onSearchResults: (filters: EventSearchFilters, events: MapEvent[]) => void;
  onSearchCleared: () => void;
  onResultClick: (event: MapEvent) => void;
};

const EMPTY_FILTER_VALUES = toFilterValues({});

function getEmptyResultsMessage(isFiltered: boolean, hasLoadError: boolean): string {
  if (hasLoadError) {
    return "Your events could not be loaded. Reload the page to try again.";
  }

  return isFiltered ? "No events match your search and filters." : "No events yet. Click the map to add one.";
}

export function EventSearchFilterPanel({
  labelOptions,
  visitCompanyOptions,
  results,
  initialFilters,
  shouldRunInitialSearch,
  isFiltered,
  hasLoadError,
  onSearchResults,
  onSearchCleared,
  onResultClick,
}: EventSearchFilterPanelProps) {
  const [values, setValues] = useState<EventFilterValues>(() => toFilterValues(initialFilters));
  const [areFiltersOpen, setAreFiltersOpen] = useState(false);
  // Remounts the filter fields on "Clear all" so an open "Custom" date range folds away too.
  const [clearCount, setClearCount] = useState(0);
  const filterFieldsId = useId();
  const filters = toSearchFilters(values);
  const { isSearching, searchError } = useLiveEventSearch({
    filters,
    shouldRunInitialSearch,
    onSearchResults,
    onSearchCleared,
  });
  const activeFilterCount = getActiveFilters(values).length;

  function changeValues(changes: Partial<EventFilterValues>) {
    setValues((current) => ({ ...current, ...changes }));
  }

  function clearAll() {
    setValues(EMPTY_FILTER_VALUES);
    setClearCount((count) => count + 1);
  }

  return (
    <section className="paper-card flex flex-1 flex-col p-4 lg:h-full lg:min-h-0">
      <div className="flex items-center justify-between max-lg:pr-12">
        <h2 className="text-2xl text-slate-900">Search Events</h2>
        {(hasActiveSearchFilters(filters) || isFiltered) && (
          <button
            type="button"
            className="text-sm font-semibold text-[color:var(--link)] transition hover:text-[color:var(--link-hover)] pointer-coarse:min-h-11"
            onClick={clearAll}
          >
            Clear all
          </button>
        )}
      </div>

      <div className="mt-3 shrink-0 space-y-3">
        <div className="flex gap-2">
          <input
            id="event-text-search"
            name="event-text-search"
            type="search"
            aria-label="Search events by name or description"
            value={values.search}
            onChange={(changeEvent) => changeValues({ search: changeEvent.target.value })}
            placeholder="Search events..."
            className="min-w-0 flex-1 rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-sm text-slate-900"
          />
          <button
            type="button"
            aria-expanded={areFiltersOpen}
            aria-controls={areFiltersOpen ? filterFieldsId : undefined}
            aria-label={activeFilterCount > 0 ? `Filters, ${activeFilterCount} active` : "Filters"}
            onClick={() => setAreFiltersOpen((isOpen) => !isOpen)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-2 text-sm font-semibold transition pointer-coarse:min-h-11 ${
              areFiltersOpen || activeFilterCount > 0
                ? "border-[color:var(--accent-weak)] bg-[color:var(--accent-weak-bg)] text-[color:var(--accent-weak-text)]"
                : "border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] text-slate-700 hover:bg-[color:var(--paper-muted)]"
            }`}
          >
            Filters
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[color:var(--accent-primary)] px-1.5 text-xs text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {areFiltersOpen ? (
          <>
            <EventFilterFields
              key={clearCount}
              id={filterFieldsId}
              values={values}
              labelOptions={labelOptions}
              visitCompanyOptions={visitCompanyOptions}
              onChange={changeValues}
            />
            {/* On a phone the open filters fill the screen, so offer the way back to the results. */}
            <button
              type="button"
              onClick={() => setAreFiltersOpen(false)}
              className="w-full rounded-[var(--radius-md)] bg-[color:var(--topbar-bg)] px-4 py-2 text-sm font-semibold text-[color:var(--topbar-text)] transition hover:bg-[color:var(--topbar-ctrl-hover)] pointer-coarse:min-h-11 lg:hidden"
            >
              {isSearching ? "Searching..." : `Show ${results.length} ${results.length === 1 ? "event" : "events"}`}
            </button>
          </>
        ) : (
          <ActiveFilterChips values={values} onChange={changeValues} />
        )}
      </div>

      {searchError && <p className="mt-2 text-sm text-red-600">{searchError}</p>}

      <div className="mt-4 flex flex-1 flex-col border-t lg:min-h-0 border-[color:var(--border-soft)] pt-3">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-700" aria-live="polite">
          {isFiltered ? `Matching events (${results.length})` : `All events (${results.length})`}
          {isSearching && <span className="ml-2 normal-case tracking-normal text-slate-500">Searching...</span>}
        </p>
        {results.length > 0 ? (
          <ul className="mt-2 space-y-2 pr-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto" aria-label="Event search results">
            {results.map((event) => (
              <li key={event.id}>
                <button
                  type="button"
                  onClick={() => onResultClick(event)}
                  className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-left text-sm text-slate-800 transition hover:bg-[color:var(--paper-muted)]"
                  aria-label={`Open event ${event.name}`}
                >
                  <p className="break-words font-medium text-slate-900">{event.name}</p>
                  {event.startDate && (
                    <p className="text-xs text-slate-600">{formatEventDateRange(event.startDate, event.endDate)}</p>
                  )}
                  {event.accessLevel === "shared" && (
                    <div className="mt-1.5 flex min-w-0">
                      <EventAccessBadge event={event} />
                    </div>
                  )}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-600">
            {getEmptyResultsMessage(isFiltered, hasLoadError)}
          </p>
        )}
      </div>
    </section>
  );
}
