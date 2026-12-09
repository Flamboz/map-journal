import { useEffect, useEffectEvent, useRef, useState } from "react";
import { fetchUserEvents, type EventSearchFilters, type MapEvent } from "../../lib/api";
import { useAuthSession } from "../../lib/useAuthSession";
import { hasActiveSearchFilters } from "./eventSearchFilters";

/** Long enough to wait out typing, short enough that a tapped chip feels instant. */
export const LIVE_SEARCH_DELAY_MS = 300;

type UseLiveEventSearchArgs = {
  filters: EventSearchFilters;
  /** False when the panel remounts over a search that is already applied, so it is not run twice. */
  shouldRunInitialSearch: boolean;
  onSearchResults: (filters: EventSearchFilters, events: MapEvent[]) => void;
  onSearchCleared: () => void;
};

/**
 * Applies the filters shortly after they change: a search while any filter is
 * set, and back to every event once the last one is removed.
 */
export function useLiveEventSearch({ filters, shouldRunInitialSearch, onSearchResults, onSearchCleared }: UseLiveEventSearchArgs) {
  const { authToken } = useAuthSession();
  const filtersKey = JSON.stringify(filters);
  const hasActiveFilters = hasActiveSearchFilters(filters);
  // The filters key the map currently shows; the initial filters count as shown unless they still need a run.
  const appliedKeyRef = useRef<string | null>(shouldRunInitialSearch && hasActiveFilters ? null : filtersKey);
  const latestRequestRef = useRef(0);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const applyFilters = useEffectEvent(async (token: string, key: string) => {
    appliedKeyRef.current = key;
    setSearchError(null);

    if (!hasActiveSearchFilters(filters)) {
      latestRequestRef.current += 1;
      setIsSearching(false);
      onSearchCleared();
      return;
    }

    const requestId = ++latestRequestRef.current;
    setIsSearching(true);

    try {
      const events = await fetchUserEvents(token, filters);
      // A newer change already replaced this search.
      if (requestId !== latestRequestRef.current) return;
      onSearchResults(filters, events);
    } catch {
      if (requestId !== latestRequestRef.current) return;
      setSearchError("Unable to search events right now.");
    } finally {
      if (requestId === latestRequestRef.current) setIsSearching(false);
    }
  });

  useEffect(() => {
    if (!authToken || filtersKey === appliedKeyRef.current) return;

    const timer = window.setTimeout(() => void applyFilters(authToken, filtersKey), LIVE_SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [authToken, filtersKey]);

  return { isSearching, searchError };
}
