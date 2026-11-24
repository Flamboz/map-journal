import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { replaceSearchParams } from "../../lib/replaceSearchParams";
import { useRefreshWhenStale } from "../components/useRefreshWhenStale";
import { fetchLastMapPosition, fetchUserEvents, type MapEvent } from "../../lib/api";
import { isUnauthorizedError } from "../../lib/api/errors";
import { signOutToSignIn } from "../../lib/signOutToSignIn";
import { WORLD_CENTER, WORLD_ZOOM } from "./mapViewConstants";
import type { CenterState } from "./mapViewTypes";

type UseMapBootstrapDataArgs = {
  status: "loading" | "authenticated" | "unauthenticated";
  authToken: string | null;
  initialError: string | null;
  linkedEventId?: string | null;
  onEventsRefreshed?: (events: MapEvent[]) => void;
};

type UseMapBootstrapDataResult = {
  centerState: CenterState;
  setCenterState: Dispatch<SetStateAction<CenterState>>;
  events: MapEvent[];
  setEvents: Dispatch<SetStateAction<MapEvent[]>>;
  eventsError: boolean;
  globalError: string | null;
  isLoaded: boolean;
  isLinkedEventMissing: boolean;
};

export function useMapBootstrapData({
  status,
  authToken,
  initialError,
  linkedEventId = null,
  onEventsRefreshed,
}: UseMapBootstrapDataArgs): UseMapBootstrapDataResult {
  const [centerState, setCenterState] = useState<CenterState>({ center: WORLD_CENTER, zoom: WORLD_ZOOM });
  const [events, setEvents] = useState<MapEvent[]>([]);
  const [eventsError, setEventsError] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(initialError);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLinkedEventMissing, setIsLinkedEventMissing] = useState(false);

  useEffect(() => {
    setGlobalError(initialError);
  }, [initialError]);

  useEffect(() => {
    if (globalError) {
      replaceSearchParams((params) => params.delete("error"));
    }
  }, [globalError]);

  useRefreshWhenStale(() => {
    if (status !== "authenticated" || !authToken) {
      return;
    }

    fetchUserEvents(authToken)
      .then((freshEvents) => {
        setEvents(freshEvents);
        onEventsRefreshed?.(freshEvents);
      })
      .catch(() => undefined);
  });

  useEffect(() => {
    if (status !== "authenticated" || !authToken) {
      return;
    }

    const currentAuthToken = authToken;
    let isActive = true;

    async function loadMapData() {
      const [positionResult, eventsResult] = await Promise.allSettled([
        fetchLastMapPosition(currentAuthToken),
        fetchUserEvents(currentAuthToken),
      ]);

      if (!isActive) {
        return;
      }

      if (positionResult.status === "fulfilled" && positionResult.value) {
        setCenterState({
          center: [positionResult.value.lat, positionResult.value.lng],
          zoom: positionResult.value.zoom,
        });
      } else {
        setCenterState({ center: WORLD_CENTER, zoom: WORLD_ZOOM });
      }

      if (eventsResult.status === "fulfilled") {
        setEvents(eventsResult.value);
        setEventsError(false);
        setIsLinkedEventMissing(
          linkedEventId !== null && !eventsResult.value.some((event) => event.id === linkedEventId),
        );
      } else if (isUnauthorizedError(eventsResult.reason)) {
        void signOutToSignIn();
        return;
      } else {
        setEvents([]);
        setEventsError(true);
      }

      setIsLoaded(true);
    }

    void loadMapData();

    return () => {
      isActive = false;
    };
  }, [authToken, linkedEventId, status]);

  return {
    centerState,
    setCenterState,
    events,
    setEvents,
    eventsError,
    globalError,
    isLoaded,
    isLinkedEventMissing,
  };
}
