import { useState } from "react";
import type { EventSearchFilters, MapEvent } from "../../lib/api";
import { replaceSearchParams } from "../../lib/replaceSearchParams";
import { countActiveSearchFilters, readSearchFiltersFromUrl, writeSearchFiltersToUrl } from "./eventSearchFilters";

type ActiveSearch = {
  filters: EventSearchFilters;
  results: MapEvent[];
};

const NO_FILTERS: EventSearchFilters = {};

function replaceUrlFilters(filters: EventSearchFilters | null) {
  replaceSearchParams((params) => writeSearchFiltersToUrl(params, filters));
}

export function useEventSearchState() {
  const [activeSearch, setActiveSearch] = useState<ActiveSearch | null>(null);
  const [panelFilters, setPanelFilters] = useState(() => readSearchFiltersFromUrl(new URLSearchParams(window.location.search)));
  const [panelKey, setPanelKey] = useState(0);

  function applyResults(filters: EventSearchFilters, results: MapEvent[]) {
    setActiveSearch({ filters, results });
    setPanelFilters(filters);
    replaceUrlFilters(filters);
  }

  function clear() {
    setActiveSearch(null);
    setPanelFilters(NO_FILTERS);
    replaceUrlFilters(null);
  }

  function clearAndResetPanel() {
    clear();
    setPanelKey((key) => key + 1);
  }

  function refreshResults(freshEvents: MapEvent[]) {
    const freshById = new Map(freshEvents.map((event) => [event.id, event]));
    setActiveSearch((search) =>
      search
        ? {
            ...search,
            results: search.results.flatMap((event) => {
              const freshEvent = freshById.get(event.id);
              return freshEvent ? [freshEvent] : [];
            }),
          }
        : null,
    );
  }

  function removeEvent(eventId: string) {
    setActiveSearch((search) =>
      search ? { ...search, results: search.results.filter((event) => event.id !== eventId) } : null,
    );
  }

  return {
    activeSearch,
    panelFilters,
    panelKey,
    activeFilterCount: activeSearch ? countActiveSearchFilters(activeSearch.filters) : 0,
    applyResults,
    clear,
    clearAndResetPanel,
    refreshResults,
    removeEvent,
  };
}
