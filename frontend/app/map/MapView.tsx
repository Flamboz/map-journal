"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import type { MapEvent, PlaceSearchResult } from "./api";
import { EventPreviewModal } from "./EventPreviewModal";
import { MapAuthProvider } from "./MapAuthContext";
import { MapCanvas } from "./MapCanvas";
import { MAP_MAX_ZOOM, MOBILE_LAYOUT_MAX_WIDTH, PIN_GROUP_DISTANCE_METERS } from "./mapViewConstants";
import { groupEventsByDistance } from "./mapViewHelpers";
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
  const { data: session, status } = useSession();
  const authToken = session?.accessToken ?? null;
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(() => window.innerWidth < MOBILE_LAYOUT_MAX_WIDTH);
  const [isMobileDraftOpen, setIsMobileDraftOpen] = useState(false);
  const currentUserEmail = session?.user?.email ?? null;
  const {
    centerState,
    setCenterState,
    events,
    setEvents,
    eventsError,
    labelOptions,
    visitCompanyOptions,
    globalError,
  } = useMapBootstrapData({ status, authToken, initialError });

  useEffect(() => {
    if (!globalError) {
      return;
    }

    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("error")) {
        url.searchParams.delete("error");
        window.history.replaceState(null, "", url.toString());
      }
    } catch {}
  }, [globalError]);

  const sectionRef = useRef<HTMLElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFullscreenSupported] = useState(() => document.fullscreenEnabled === true);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      sectionRef.current?.requestFullscreen().catch(() => undefined);
    } else {
      document.exitFullscreen().catch(() => undefined);
    }
  }

  const [eventsVersion, setEventsVersion] = useState(0);
  const groupedEvents = useMemo(() => groupEventsByDistance(events, PIN_GROUP_DISTANCE_METERS), [events]);
  const {
    selectedEventIndex,
    selectedGroup,
    clearSelection,
    openGroup,
    showNextEvent,
    showPreviousEvent,
  } = useMapPreviewNavigation(groupedEvents);

  const {
    draftPosition,
    draftAddress,
    isResolvingAddress,
    saveError,
    isSaving,
    saveStatus,
    hasCreatedEvent,
    openDraftFromMapClick,
    openDraftFromPlace,
    resetDraftState,
    saveDraftEvent,
  } = useDraftPinState({
    authToken,
    onDraftOpened: clearSelection,
    onEventSaved: (newEvent) => {
      setEvents((previousEvents) => {
        const existingIndex = previousEvents.findIndex((event) => event.id === newEvent.id);
        if (existingIndex === -1) {
          return [newEvent, ...previousEvents];
        }

        return previousEvents.map((event) => (event.id === newEvent.id ? { ...event, ...newEvent } : event));
      });
    },
  });

  function focusEventResult(event: MapEvent) {
    setCenterState((previous) => ({
      center: [event.lat, event.lng],
      zoom: previous.zoom,
    }));

    const groupIndex = groupedEvents.findIndex((group) => group.events.some((groupEvent) => groupEvent.id === event.id));
    if (groupIndex >= 0) {
      openGroup(groupIndex);
    }
  }

  function handleDesktopResultsLoaded(nextEvents: MapEvent[]) {
    clearSelection();
    setEvents(nextEvents);
  }

  function handleDesktopResultClick(event: MapEvent) {
    focusEventResult(event);
  }

  function handleMobileResultsLoaded(nextEvents: MapEvent[]) {
    clearSelection();
    setEvents(nextEvents);
    setIsLeftSidebarOpen(false);
  }

  function handleMobileResultClick(event: MapEvent) {
    focusEventResult(event);
    setIsLeftSidebarOpen(false);
  }

  function handlePlaceSelect(place: PlaceSearchResult) {
    openDraftFromPlace(place);
    setIsLeftSidebarOpen(false);
    setIsMobileDraftOpen(true);
    setCenterState((previous) => ({
      center: [place.lat, place.lng],
      zoom: previous.zoom,
    }));
  }

  function handleMapClickDraft(coords: { lat: number; lng: number }) {
    openDraftFromMapClick(coords);
    setIsMobileDraftOpen(true);
  }

  const { isLocating, locationError, locate } = useCurrentLocation({
    onLocated: (coords) => {
      handleMapClickDraft(coords);
      setCenterState({ center: [coords.lat, coords.lng], zoom: MAP_MAX_ZOOM });
    },
  });

  function handleCloseDraftForm() {
    setIsMobileDraftOpen(false);
  }

  function handleCancelDraft() {
    resetDraftState();
    setIsMobileDraftOpen(false);
  }

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsLeftSidebarOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  useEffect(() => {
    function updateViewport() {
      setIsMobileViewport(window.innerWidth < MOBILE_LAYOUT_MAX_WIDTH);
    }

    window.addEventListener("resize", updateViewport);

    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  const desktopMapCanvas = (
    <MapCanvas
      centerState={centerState}
      groupedEvents={groupedEvents}
      draftPosition={draftPosition}
      eventsVersion={eventsVersion}
      eventsError={eventsError}
      globalError={globalError}
      isFullscreen={isFullscreen}
      isFullscreenSupported={isFullscreenSupported}
      isLocating={isLocating}
      locationError={locationError}
      onMapClick={handleMapClickDraft}
      onOpenGroup={openGroup}
      onToggleFullscreen={toggleFullscreen}
      onLocate={locate}
    />
  );

  const mobileMapCanvas = (
    <MapCanvas
      centerState={centerState}
      groupedEvents={groupedEvents}
      draftPosition={draftPosition}
      eventsVersion={eventsVersion}
      showStatusOverlays={false}
      isFullscreen={isFullscreen}
      isFullscreenSupported={isFullscreenSupported}
      isLocating={isLocating}
      locationError={locationError}
      onMapClick={handleMapClickDraft}
      onOpenGroup={openGroup}
      onToggleFullscreen={toggleFullscreen}
      onLocate={locate}
    />
  );

  return (
    <MapAuthProvider authToken={authToken} currentUserEmail={currentUserEmail}>
      <section ref={sectionRef} className="h-screen-minus-topbar relative w-full overflow-hidden" aria-label="map-view">
        {isFullscreen || isMobileViewport ? (
          <MapViewMobileLayout
            mapCanvas={isMobileViewport ? mobileMapCanvas : desktopMapCanvas}
            isLeftSidebarOpen={isLeftSidebarOpen}
            isMobileDraftOpen={isMobileDraftOpen}
            draftPosition={draftPosition}
            draftAddress={draftAddress}
            isResolvingAddress={isResolvingAddress}
            saveError={saveError}
            isSaving={isSaving}
            saveStatus={saveStatus}
            hasCreatedEvent={hasCreatedEvent}
            labelOptions={labelOptions}
            visitCompanyOptions={visitCompanyOptions}
            onCloseDraft={handleCloseDraftForm}
            onCloseSidebar={() => setIsLeftSidebarOpen(false)}
            onCancelDraft={handleCancelDraft}
            onOpenDraft={() => setIsMobileDraftOpen(true)}
            onOpenSidebar={() => setIsLeftSidebarOpen(true)}
            onPlaceSelect={handlePlaceSelect}
            onResultClick={handleMobileResultClick}
            onResultsLoaded={handleMobileResultsLoaded}
            onSaveDraft={saveDraftEvent}
          />
        ) : (
          <MapViewDesktopLayout
            mapCanvas={desktopMapCanvas}
            labelOptions={labelOptions}
            visitCompanyOptions={visitCompanyOptions}
            draftPosition={draftPosition}
            draftAddress={draftAddress}
            isResolvingAddress={isResolvingAddress}
            saveError={saveError}
            isSaving={isSaving}
            saveStatus={saveStatus}
            hasCreatedEvent={hasCreatedEvent}
            onCancelDraft={resetDraftState}
            onPlaceSelect={handlePlaceSelect}
            onResultClick={handleDesktopResultClick}
            onResultsLoaded={handleDesktopResultsLoaded}
            onSaveDraft={saveDraftEvent}
          />
        )}

        {selectedGroup && (
          <EventPreviewModal
            events={selectedGroup.events}
            currentIndex={selectedEventIndex}
            onClose={clearSelection}
            onPrevious={showPreviousEvent}
            onNext={showNextEvent}
            onDelete={(deletedId) => {
              // remove the deleted event from local state so the pin vanishes immediately
              setEvents((previous) => previous.filter((ev) => ev.id !== deletedId));
              // bump version to force MarkerClusterGroup remount
              setEventsVersion((v) => v + 1);
              // clear selection to close the preview
              clearSelection();
            }}
          />
        )}
      </section>
    </MapAuthProvider>
  );
}
