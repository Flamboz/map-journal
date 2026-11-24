"use client";

import { type FormEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import { fetchUserEvents, type EventSearchFilters, type MapEvent } from "../../lib/api";
import { formatEventDateRange } from "../../lib/dates";
import { useAuthSession } from "../../lib/useAuthSession";
import { EventAccessBadge } from "../components/EventAccessBadge";
import { EventLabelsPicker } from "../components/EventFormFields";
import { hasActiveSearchFilters } from "./eventSearchFilters";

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
  const { authToken } = useAuthSession();
  const [search, setSearch] = useState(initialFilters.search ?? "");
  const [dateFrom, setDateFrom] = useState(initialFilters.dateFrom ?? "");
  const [dateTo, setDateTo] = useState(initialFilters.dateTo ?? "");
  const [selectedLabels, setSelectedLabels] = useState<string[]>(initialFilters.labels ?? []);
  const [visitCompany, setVisitCompany] = useState(initialFilters.visitCompany ?? "");
  const pendingInitialFiltersRef = useRef(
    shouldRunInitialSearch && hasActiveSearchFilters(initialFilters) ? initialFilters : null,
  );
  const [isSearchingEvents, setIsSearchingEvents] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [searchError, setSearchError] = useState<string | null>(null);
  const currentFilters: EventSearchFilters = {
    search: search.trim() || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    labels: selectedLabels.length > 0 ? selectedLabels : undefined,
    visitCompany: visitCompany || undefined,
  };
  const hasActiveFilters = hasActiveSearchFilters(currentFilters);

  function clearFilters() {
    setSearch("");
    setDateFrom("");
    setDateTo("");
    setSelectedLabels([]);
    setVisitCompany("");
    setSearchError(null);
    onSearchCleared();
  }

  async function runSearch(token: string, filters: EventSearchFilters) {
    setSearchError(null);
    setIsSearchingEvents(true);

    try {
      onSearchResults(filters, await fetchUserEvents(token, filters));
    } catch {
      setSearchError("Unable to search events right now.");
    } finally {
      setIsSearchingEvents(false);
    }
  }

  const runInitialSearch = useEffectEvent(runSearch);

  useEffect(() => {
    const filters = pendingInitialFiltersRef.current;
    if (!filters || !authToken) {
      return;
    }

    pendingInitialFiltersRef.current = null;
    void runInitialSearch(authToken, filters);
  }, [authToken]);

  async function handleEventSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!authToken) {
      setSearchError("You need to sign in before searching events.");
      return;
    }

    if (!hasActiveFilters) {
      setSearchError(null);
      onSearchCleared();
      return;
    }

    await runSearch(authToken, currentFilters);
  }

  return (
    <section className="paper-card flex flex-1 flex-col p-4 lg:h-full lg:min-h-0">
      <div className="flex items-center justify-between max-lg:pr-12">
        <h2 className="text-2xl text-slate-900">Search Events</h2>
        {(hasActiveFilters || isFiltered) && (
          <button
            type="button"
            className="text-sm font-semibold text-[color:var(--link)] transition hover:text-[color:var(--link-hover)] pointer-coarse:min-h-11"
            onClick={clearFilters}
          >
            Clear all
          </button>
        )}
      </div>

      <form className="mt-3 shrink-0 space-y-3" onSubmit={handleEventSearch}>
        <div>
          <input
            id="event-text-search"
            name="event-text-search"
            type="text"
            aria-label="Search events by name or description"
            value={search}
            onChange={(changeEvent) => {
              setSearch(changeEvent.target.value);
              if (searchError) {
                setSearchError(null);
              }
            }}
            placeholder="Search by name or description..."
            className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-full border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-700 transition hover:bg-[color:var(--paper-muted)] pointer-coarse:min-h-11"
            onClick={() => setShowFilters((previous) => !previous)}
          >
            {showFilters ? "Hide filters" : "Show filters"}
          </button>
          <button
            type="submit"
            className="rounded-[var(--radius-md)] bg-[color:var(--topbar-bg)] px-4 py-1.5 text-sm font-semibold text-[color:var(--topbar-text)] transition hover:translate-y-[-1px] hover:bg-[color:var(--topbar-ctrl-hover)] disabled:opacity-60 pointer-coarse:min-h-11"
            disabled={isSearchingEvents}
          >
            {isSearchingEvents ? "Searching..." : "Search"}
          </button>
        </div>

        {showFilters && (
          <div className="space-y-3 border-t border-[color:var(--border-soft)] pt-3 pr-1 lg:max-h-64 lg:overflow-y-auto">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-700" htmlFor="event-date-from">
                  Date from
                </label>
                <input
                  id="event-date-from"
                  type="date"
                  value={dateFrom}
                  onChange={(changeEvent) => {
                    setDateFrom(changeEvent.target.value);
                    if (searchError) {
                      setSearchError(null);
                    }
                  }}
                  className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-2 py-1 text-sm text-slate-900 pointer-coarse:min-h-11"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-700" htmlFor="event-date-to">
                  Date to
                </label>
                <input
                  id="event-date-to"
                  type="date"
                  value={dateTo}
                  onChange={(changeEvent) => {
                    setDateTo(changeEvent.target.value);
                    if (searchError) {
                      setSearchError(null);
                    }
                  }}
                  className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-2 py-1 text-sm text-slate-900 pointer-coarse:min-h-11"
                />
              </div>
            </div>

            <div
              onChange={() => {
                if (searchError) {
                  setSearchError(null);
                }
              }}
              className="rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] p-3"
            >
              <EventLabelsPicker
                labelOptions={labelOptions}
                selectedLabels={selectedLabels}
                onLabelsChange={setSelectedLabels}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-700" htmlFor="event-visit-company-filter">
                Visit company
              </label>
              <select
                id="event-visit-company-filter"
                value={visitCompany}
                onChange={(changeEvent) => {
                  setVisitCompany(changeEvent.target.value);
                  if (searchError) {
                    setSearchError(null);
                  }
                }}
                className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-2 py-1 text-sm text-slate-900 pointer-coarse:min-h-11"
              >
                <option value="">Any</option>
                {visitCompanyOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </form>

      {searchError && <p className="mt-2 text-sm text-red-600">{searchError}</p>}

      <div className="mt-4 flex flex-1 flex-col border-t lg:min-h-0 border-[color:var(--border-soft)] pt-3">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-700" aria-live="polite">
          {isFiltered ? `Matching events (${results.length})` : `All events (${results.length})`}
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
                  {event.accessLevel === "shared" && (
                    <div className="mt-2">
                      <EventAccessBadge event={event} />
                    </div>
                  )}
                  {event.startDate && (
                    <p className="text-xs text-slate-600">{formatEventDateRange(event.startDate, event.endDate)}</p>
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
