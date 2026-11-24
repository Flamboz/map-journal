"use client";

import { type FormEvent, useCallback, useState } from "react";
import { type PlaceSearchResult, searchPlaces } from "../../lib/api";
import { useAuthSession } from "../../lib/useAuthSession";

export function usePlaceSearch() {
  const { authToken } = useAuthSession();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  function changeQuery(nextQuery: string) {
    setQuery(nextQuery);
    setMessage(null);
  }

  const clear = useCallback(() => {
    setQuery("");
    setResults([]);
    setMessage(null);
  }, []);

  function clearResults() {
    setResults([]);
    setMessage(null);
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedQuery = query.trim();
    if (!normalizedQuery) {
      setResults([]);
      setMessage("Enter a place to search.");
      return;
    }

    if (!authToken) {
      setResults([]);
      setMessage("Sign in to search places.");
      return;
    }

    setIsSearching(true);
    setMessage(null);

    try {
      const places = await searchPlaces(authToken, normalizedQuery);
      setResults(places);
      setMessage(places.length === 0 ? "No places found." : null);
    } catch {
      setResults([]);
      setMessage("Unable to search places right now.");
    } finally {
      setIsSearching(false);
    }
  }

  return { query, results, message, isSearching, changeQuery, clear, clearResults, search };
}
