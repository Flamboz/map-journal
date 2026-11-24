import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { fetchLastMapPosition, fetchUserEvents, type MapEvent } from "../../lib/api";
import { WORLD_CENTER, WORLD_ZOOM } from "./mapViewConstants";
import type { CenterState } from "./mapViewTypes";

type UseMapBootstrapDataArgs = {
  status: "loading" | "authenticated" | "unauthenticated";
  authToken: string | null;
  initialError: string | null;
};

type UseMapBootstrapDataResult = {
  centerState: CenterState;
  setCenterState: Dispatch<SetStateAction<CenterState>>;
  events: MapEvent[];
  setEvents: Dispatch<SetStateAction<MapEvent[]>>;
  eventsError: boolean;
  globalError: string | null;
};

export function useMapBootstrapData({
  status,
  authToken,
  initialError,
}: UseMapBootstrapDataArgs): UseMapBootstrapDataResult {
  const [centerState, setCenterState] = useState<CenterState>({ center: WORLD_CENTER, zoom: WORLD_ZOOM });
  const [events, setEvents] = useState<MapEvent[]>([]);
  const [eventsError, setEventsError] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(initialError);

  useEffect(() => {
    setGlobalError(initialError);
  }, [initialError]);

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
      } else {
        setEvents([]);
        setEventsError(true);
      }
    }

    void loadMapData();

    return () => {
      isActive = false;
    };
  }, [authToken, status]);

  return {
    centerState,
    setCenterState,
    events,
    setEvents,
    eventsError,
    globalError,
  };
}
