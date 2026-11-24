import { useCallback, useEffect, useRef } from "react";
import { saveMapPosition } from "../../lib/api";
import type { Coordinates } from "./mapViewTypes";

const SAVE_DELAY_MS = 1500;

export function useSaveMapPosition(authToken: string | null, isEnabled: boolean) {
  const timeoutRef = useRef<number | null>(null);
  const pendingSaveRef = useRef<(() => void) | null>(null);
  const lastSavedKeyRef = useRef<string | null>(null);

  const flushPendingSave = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    const save = pendingSaveRef.current;
    pendingSaveRef.current = null;
    save?.();
  }, []);

  useEffect(() => flushPendingSave, [flushPendingSave]);

  return useCallback(
    (position: Coordinates & { zoom: number }) => {
      const zoom = Math.round(position.zoom);
      const positionKey = `${position.lat.toFixed(5)},${position.lng.toFixed(5)},${zoom}`;
      if (!authToken || !isEnabled || positionKey === lastSavedKeyRef.current) {
        return;
      }

      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }

      pendingSaveRef.current = () => {
        saveMapPosition(authToken, { ...position, zoom })
          .then(() => {
            lastSavedKeyRef.current = positionKey;
          })
          .catch(() => undefined);
      };
      timeoutRef.current = window.setTimeout(flushPendingSave, SAVE_DELAY_MS);
    },
    [authToken, flushPendingSave, isEnabled],
  );
}
