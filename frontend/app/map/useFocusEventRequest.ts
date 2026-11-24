import { useEffect, useEffectEvent, useRef } from "react";
import { replaceSearchParams } from "../../lib/replaceSearchParams";
import { findEventPosition, type MapEventGroup } from "./mapViewHelpers";

type UseFocusEventRequestArgs = {
  linkedEventId: string | null;
  isLoaded: boolean;
  groupedEvents: MapEventGroup[];
  onFocus: (groupIndex: number, eventIndex: number) => void;
};

export function useFocusEventRequest({ linkedEventId, isLoaded, groupedEvents, onFocus }: UseFocusEventRequestArgs) {
  const pendingEventIdRef = useRef(linkedEventId);
  const focus = useEffectEvent(onFocus);

  useEffect(() => {
    if (isLoaded && linkedEventId) {
      replaceSearchParams((params) => params.delete("event"));
    }
  }, [isLoaded, linkedEventId]);

  useEffect(() => {
    const eventId = pendingEventIdRef.current;
    if (!eventId) {
      return;
    }

    const position = findEventPosition(groupedEvents, eventId);
    if (!position) {
      return;
    }

    pendingEventIdRef.current = null;
    focus(position.groupIndex, position.eventIndex);
  }, [groupedEvents]);

  return function requestFocus(eventId: string) {
    pendingEventIdRef.current = eventId;
  };
}
