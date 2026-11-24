import { type RefObject, useEffect, useState } from "react";
import { MOBILE_LAYOUT_MAX_WIDTH } from "./mapViewConstants";

export function useMapViewport(sectionRef: RefObject<HTMLElement | null>, onEscape: () => void) {
  const [isMobileViewport, setIsMobileViewport] = useState(() => window.innerWidth < MOBILE_LAYOUT_MAX_WIDTH);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFullscreenSupported] = useState(() => document.fullscreenEnabled === true);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }

    function handleResize() {
      setIsMobileViewport(window.innerWidth < MOBILE_LAYOUT_MAX_WIDTH);
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onEscape();
      }
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    window.addEventListener("resize", handleResize);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [onEscape]);

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    } else {
      sectionRef.current?.requestFullscreen().catch(() => undefined);
    }
  }

  return { isFullscreen, isFullscreenSupported, isMobileLayout: isFullscreen || isMobileViewport, toggleFullscreen };
}
