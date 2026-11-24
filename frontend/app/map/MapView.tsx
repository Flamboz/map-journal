"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MapEvent, PlaceSearchResult } from "../../lib/api";
import { useAuthSession } from "../../lib/useAuthSession";
import { useEventFieldOptions } from "../components/useEventFieldOptions";
import { EventDraftForm } from "./EventDraftForm";
import { EventPreviewModal } from "./EventPreviewModal";
import { EventSearchFilterPanel } from "./EventSearchFilterPanel";
import { LeftSidebar } from "./LeftSidebar";
import { MapCanvas } from "./MapCanvas";
import { MAP_MAX_ZOOM, MOBILE_LAYOUT_MAX_WIDTH, PIN_GROUP_DISTANCE_METERS } from "./mapViewConstants";
import { groupEventsByDistance } from "./mapViewHelpers";
import type { Coordinates } from "./mapViewTypes";
import { MapViewDesktopLayout } from "./MapViewDesktopLayout";
import { MapViewMobileLayout } from "./MapViewMobileLayout";
import { useCurrentLocation } from "./useCurrentLocation";
import { useDraftPinState } from "./useDraftPinState";
import { useMapBootstrapData } from "./useMapBootstrapData";
import { useMapPreviewNavigation } from "./useMapPreviewNavigation";

type MapViewProps = {
  initialError?: string | null;
};

export default function MapView({ initialError = null }: MapViewProps) {
  const { status, authToken } = useAuthSession();
  const { labelOptions, visitCompanyOptions } = useEventFieldOptions();
  const { centerState, setCenterState, events, setEvents, eventsError, globalError } = useMapBootstrapData({
    status,
    authToken,
    initialError,
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(() => window.innerWidth < MOBILE_LAYOUT_MAX_WIDTH);
  const [isMobileDraftOpen, setIsMobileDraftOpen] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFullscreenSupported] = useState(() => document.fullscreenEnabled === true);
  const [eventsVersion, setEventsVersion] = useState(0);
  const isMobileLayout = isFullscreen || isMobileViewport;

  const groupedEvents = useMemo(() => groupEventsByDistance(events, PIN_GROUP_DISTANCE_METERS), [events]);
  const preview = useMapPreviewNavigation(groupedEvents);

  const draft = useDraftPinState({
    authToken,
    onDraftOpened: preview.clearSelection,
    onEventSaved: (savedEvent) => {
      setEvents((previousEvents) =>
        previousEvents.some((event) => event.id === savedEvent.id)
          ? previousEvents.map((event) => (event.id === savedEvent.id ? savedEvent : event))
          : [savedEvent, ...previousEvents],
      );
    },
  });

  useEffect(() => {
    if (!globalError) {
      return;
    }

    const url = new URL(window.location.href);
    if (url.searchParams.has("error")) {
      url.searchParams.delete("error");
      window.history.replaceState(null, "", url.toString());
    }
  }, [globalError]);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }

    function handleResize() {
      setIsMobileViewport(window.innerWidth < MOBILE_LAYOUT_MAX_WIDTH);
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsSidebarOpen(false);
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
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    } else {
      sectionRef.current?.requestFullscreen().catch(() => undefined);
    }
  }

  function centerOn(coords: Coordinates, zoom?: number) {
    setCenterState((previous) => ({ center: [coords.lat, coords.lng], zoom: zoom ?? previous.zoom }));
  }

  function handleResultsLoaded(nextEvents: MapEvent[]) {
    preview.clearSelection();
    setEvents(nextEvents);
    setIsSidebarOpen(false);
  }

  function handleResultClick(event: MapEvent) {
    centerOn(event);
    const groupIndex = groupedEvents.findIndex((group) => group.events.some((groupEvent) => groupEvent.id === event.id));
    if (groupIndex >= 0) {
      preview.openGroup(groupIndex);
    }
    setIsSidebarOpen(false);
  }

  function handleMapClick(coords: Coordinates) {
    draft.openDraftFromMapClick(coords);
    setIsMobileDraftOpen(true);
  }

  function handlePlaceSelect(place: PlaceSearchResult) {
    draft.openDraftFromPlace(place);
    setIsSidebarOpen(false);
    setIsMobileDraftOpen(true);
    centerOn(place);
  }

  function handleCancelDraft() {
    draft.resetDraftState();
    setIsMobileDraftOpen(false);
  }

  function handleEventDeleted(deletedId: string) {
    setEvents((previous) => previous.filter((event) => event.id !== deletedId));
    // bump version to force MarkerClusterGroup remount
    setEventsVersion((version) => version + 1);
    preview.clearSelection();
  }

  const { isLocating, locationError, locate } = useCurrentLocation({
    onLocated: (coords) => {
      handleMapClick(coords);
      centerOn(coords, MAP_MAX_ZOOM);
    },
  });

  const mapCanvas = (
    <MapCanvas
      centerState={centerState}
      groupedEvents={groupedEvents}
      draftPosition={draft.draftPosition}
      eventsVersion={eventsVersion}
      eventsError={eventsError}
      globalError={globalError}
      showStatusOverlays={!isMobileViewport}
      isFullscreen={isFullscreen}
      isFullscreenSupported={isFullscreenSupported}
      isLocating={isLocating}
      locationError={locationError}
      onMapClick={handleMapClick}
      onOpenGroup={preview.openGroup}
      onToggleFullscreen={toggleFullscreen}
      onLocate={locate}
    />
  );

  const sidebar = (
    <LeftSidebar>
      <EventSearchFilterPanel
        labelOptions={labelOptions}
        visitCompanyOptions={visitCompanyOptions}
        results={events}
        onResultsLoaded={handleResultsLoaded}
        onResultClick={handleResultClick}
      />
    </LeftSidebar>
  );

  const draftPanel = (
    <EventDraftForm
      draft={draft}
      labelOptions={labelOptions}
      visitCompanyOptions={visitCompanyOptions}
      onCancel={handleCancelDraft}
      onPlaceSelect={handlePlaceSelect}
    />
  );

  return (
    <section ref={sectionRef} className="h-screen-minus-topbar relative w-full overflow-hidden" aria-label="map-view">
      {isMobileLayout ? (
        <MapViewMobileLayout
          mapCanvas={mapCanvas}
          sidebar={sidebar}
          draftPanel={draftPanel}
          hasDraft={draft.draftPosition !== null}
          isSidebarOpen={isSidebarOpen}
          isDraftOpen={isMobileDraftOpen}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onCloseSidebar={() => setIsSidebarOpen(false)}
          onOpenDraft={() => setIsMobileDraftOpen(true)}
          onCloseDraft={() => setIsMobileDraftOpen(false)}
        />
      ) : (
        <MapViewDesktopLayout mapCanvas={mapCanvas} sidebar={sidebar} draftPanel={draftPanel} />
      )}

      {preview.selectedGroup && (
        <EventPreviewModal
          events={preview.selectedGroup.events}
          currentIndex={preview.selectedEventIndex}
          onClose={preview.clearSelection}
          onPrevious={preview.showPreviousEvent}
          onNext={preview.showNextEvent}
          onDelete={handleEventDeleted}
        />
      )}
    </section>
  );
}
