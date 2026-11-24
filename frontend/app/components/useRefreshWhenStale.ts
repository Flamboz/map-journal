import { useEffect, useEffectEvent, useRef } from "react";

export const MEDIA_LINK_REFRESH_AFTER_MS = 45 * 60 * 1000;

export function useRefreshWhenStale(onRefresh: () => void) {
  const loadedAtRef = useRef(0);
  const refresh = useEffectEvent(onRefresh);

  useEffect(() => {
    loadedAtRef.current = Date.now();

    function refreshIfStale() {
      if (document.visibilityState !== "visible" || Date.now() - loadedAtRef.current < MEDIA_LINK_REFRESH_AFTER_MS) {
        return;
      }

      loadedAtRef.current = Date.now();
      refresh();
    }

    document.addEventListener("visibilitychange", refreshIfStale);
    window.addEventListener("focus", refreshIfStale);
    const intervalId = window.setInterval(refreshIfStale, MEDIA_LINK_REFRESH_AFTER_MS);
    return () => {
      document.removeEventListener("visibilitychange", refreshIfStale);
      window.removeEventListener("focus", refreshIfStale);
      window.clearInterval(intervalId);
    };
  }, []);
}
