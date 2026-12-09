"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { type EventSearchFilters, fetchUserEvents, type MapEvent, type PlaceSearchResult } from "../../lib/api";
import { useAuthSession } from "../../lib/useAuthSession";
import { useEventFieldOptions } from "../components/useEventFieldOptions";
import { EventDraftForm } from "./EventDraftForm";
import { EventPreviewModal } from "./EventPreviewModal";
import { EventSearchFilterPanel } from "./EventSearchFilterPanel";
import { upsertEvent } from "./eventSearchFilters";
import { LeftSidebar } from "./LeftSidebar";
import { MapCanvas } from "./MapCanvas";
import type { FitBoundsRequest } from "./MapLeafletHelpers";
import { FOCUSED_EVENT_ZOOM, MAP_MAX_ZOOM, PIN_GROUP_DISTANCE_METERS } from "./mapViewConstants";
import { findEventPosition, groupEventsByDistance, isInsideBounds } from "./mapViewHelpers";
import type { Coordinates, MapBounds } from "./mapViewTypes";
import { getPlaceOptions } from "../../lib/eventPlace";
import { MapViewDesktopLayout } from "./MapViewDesktopLayout";
import { MapViewMobileLayout } from "./MapViewMobileLayout";
import { SavedEventToast } from "./SavedEventToast";
import { useCurrentLocation } from "./useCurrentLocation";
import { useDraftPinState } from "./useDraftPinState";
import { useEventDraftForm } from "./useEventDraftForm";
import { useEventSearchState } from "./useEventSearchState";
import { useSavedEventNotice } from "./useSavedEventNotice";
import { useFocusEventRequest } from "./useFocusEventRequest";
import { useMapBootstrapData } from "./useMapBootstrapData";
import { useMapPreviewNavigation } from "./useMapPreviewNavigation";
import { useMapViewport } from "./useMapViewport";
import { useSaveMapPosition } from "./useSaveMapPosition";

type MapViewProps = {
  initialError?: string | null;
  focusEventId?: string | null;
};

const MISSING_LINKED_EVENT_MESSAGE = "That event no longer exists or isn't shared with you.";

export default function MapView({ initialError = null, focusEventId = null }: MapViewProps) {
  const { status, authToken } = useAuthSession();
  const { labelOptions, visitCompanyOptions } = useEventFieldOptions();
  const search = useEventSearchState();
  const { centerState, setCenterState, setEvents, events, eventsError, globalError, isLoaded, isLinkedEventMissing } =
    useMapBootstrapData({
    status,
    authToken,
    initialError,
    linkedEventId: focusEventId,
    onEventsRefreshed: (freshEvents) => {
      search.refreshResults(freshEvents);
      refreshMarkers();
    },
  });

  const sectionRef = useRef<HTMLElement>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileDraftOpen, setIsMobileDraftOpen] = useState(false);
  const [eventsVersion, setEventsVersion] = useState(0);
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>(focusEventId);
  const draftForm = useEventDraftForm();
  const savedNotice = useSavedEventNotice();
  const [fitBoundsRequest, setFitBoundsRequest] = useState<FitBoundsRequest | null>(null);
  const closeSidebar = useCallback(() => setIsSidebarOpen(false), [setIsSidebarOpen]);
  const viewport = useMapViewport(sectionRef, closeSidebar);
  const saveMapPositionLater = useSaveMapPosition(authToken, isLoaded);
  const visibleEvents = search.activeSearch?.results ?? events;
  const [isAreaOnly, setIsAreaOnly] = useState(false);
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const listedEvents =
    isAreaOnly && mapBounds ? visibleEvents.filter((event) => isInsideBounds(event, mapBounds)) : visibleEvents;
  const placeOptions = useMemo(() => getPlaceOptions(events), [events]);

  const groupedEvents = useMemo(
    () => groupEventsByDistance(visibleEvents, PIN_GROUP_DISTANCE_METERS),
    [visibleEvents],
  );
  const preview = useMapPreviewNavigation(groupedEvents);

  function centerOn(coords: Coordinates, zoom?: number) {
    setCenterState((previous) => ({ center: [coords.lat, coords.lng], zoom: zoom ?? previous.zoom }));
  }

  function openEventAt(groupIndex: number, eventIndex: number, zoom?: number) {
    const group = groupedEvents[groupIndex];
    centerOn(group, zoom);
    preview.openGroup(groupIndex, eventIndex);
  }

  const requestFocus = useFocusEventRequest({
    linkedEventId: focusEventId,
    isLoaded,
    groupedEvents,
    onFocus: (groupIndex, eventIndex) => openEventAt(groupIndex, eventIndex, FOCUSED_EVENT_ZOOM),
  });

  const draft = useDraftPinState({
    authToken,
    onDraftOpened: preview.clearSelection,
    onEventSaved: (savedEvent) => {
      setEvents((previousEvents) => upsertEvent(previousEvents, savedEvent));
    },
    onSaveCompleted: (savedEvent) => {
      const filters = search.activeSearch?.filters;
      setIsMobileDraftOpen(false);
      if (!filters || !authToken) {
        savedNotice.show(savedEvent, false);
        return;
      }

      fetchUserEvents(authToken, filters)
        .then((results) => {
          search.applyResults(filters, results);
          refreshMarkers();
          savedNotice.show(savedEvent, !results.some((event) => event.id === savedEvent.id));
        })
        .catch(() => savedNotice.show(savedEvent, false));
    },
  });

  function fitMapToEvents(eventsToShow: MapEvent[]) {
    if (eventsToShow.length === 0) {
      return;
    }

    setFitBoundsRequest((previous) => ({
      bounds: eventsToShow.map((event): [number, number] => [event.lat, event.lng]),
      requestId: (previous?.requestId ?? 0) + 1,
    }));
  }

  function refreshMarkers() {
    preview.clearSelection();
    setEventsVersion((version) => version + 1);
  }

  function handleSearchResults(filters: EventSearchFilters, results: MapEvent[]) {
    search.applyResults(filters, results);
    refreshMarkers();
    fitMapToEvents(results);
  }

  function handleSearchCleared() {
    search.clear();
    refreshMarkers();
  }

  function handleShowSavedEvent() {
    const notice = savedNotice.notice;
    if (!notice) {
      return;
    }

    const position = findEventPosition(groupedEvents, notice.event.id);
    if (position) {
      openEventAt(position.groupIndex, position.eventIndex, FOCUSED_EVENT_ZOOM);
    } else {
      requestFocus(notice.event.id);
      search.clearAndResetPanel();
      refreshMarkers();
    }

    savedNotice.dismiss();
  }

  function handleResultClick(event: MapEvent) {
    const position = findEventPosition(groupedEvents, event.id);
    if (position) {
      openEventAt(position.groupIndex, position.eventIndex);
    }

    setIsSidebarOpen(false);
  }

  function handleMapClick(coords: Coordinates) {
    setHighlightedEventId(null);
    draft.openDraftFromMapClick(coords);
  }

  function handleOpenGroup(groupIndex: number) {
    if (!groupedEvents[groupIndex]?.events.some((event) => event.id === highlightedEventId)) {
      setHighlightedEventId(null);
    }
    preview.openGroup(groupIndex);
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
    search.removeEvent(deletedId);
    refreshMarkers();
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
      highlightedEventId={highlightedEventId}
      draftPosition={draft.draftPosition}
      eventsVersion={eventsVersion}
      fitBoundsRequest={fitBoundsRequest}
      eventsError={eventsError}
      globalError={globalError ?? (isLinkedEventMissing ? MISSING_LINKED_EVENT_MESSAGE : null)}
      isFullscreen={viewport.isFullscreen}
      isFullscreenSupported={viewport.isFullscreenSupported}
      isLocating={isLocating}
      locationError={locationError}
      onMapClick={handleMapClick}
      onMapMoveEnd={saveMapPositionLater}
      onMapBoundsChange={setMapBounds}
      onShowAllEvents={() => fitMapToEvents(visibleEvents)}
      onOpenGroup={handleOpenGroup}
      onToggleFullscreen={viewport.toggleFullscreen}
      onLocate={locate}
    />
  );

  const sidebar = (
    <LeftSidebar>
      <EventSearchFilterPanel
        key={search.panelKey}
        labelOptions={labelOptions}
        visitCompanyOptions={visitCompanyOptions}
        results={listedEvents}
        placeOptions={placeOptions}
        isAreaOnly={isAreaOnly}
        onAreaOnlyChange={setIsAreaOnly}
        initialFilters={search.panelFilters}
        shouldRunInitialSearch={search.activeSearch === null}
        isFiltered={search.activeSearch !== null}
        hasLoadError={eventsError}
        onSearchResults={handleSearchResults}
        onSearchCleared={handleSearchCleared}
        onResultClick={handleResultClick}
      />
    </LeftSidebar>
  );

  const draftPanel = (
    <EventDraftForm
      draft={draft}
      form={draftForm}
      labelOptions={labelOptions}
      visitCompanyOptions={visitCompanyOptions}
      onCancel={handleCancelDraft}
      onPlaceSelect={handlePlaceSelect}
    />
  );

  return (
    <section ref={sectionRef} className="h-screen-minus-topbar relative w-full overflow-hidden" aria-label="map-view">
      {viewport.isMobileLayout ? (
        <MapViewMobileLayout
          mapCanvas={mapCanvas}
          sidebar={sidebar}
          draftPanel={draftPanel}
          hasDraft={draft.draftPosition !== null}
          isDraftDirty={draftForm.formState.isDirty && draft.draftPosition !== null && !draft.hasCreatedEvent}
          activeFilterCount={search.activeFilterCount}
          isSidebarOpen={isSidebarOpen}
          isDraftOpen={isMobileDraftOpen}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onCloseSidebar={closeSidebar}
          onOpenDraft={() => setIsMobileDraftOpen(true)}
          onCloseDraft={() => setIsMobileDraftOpen(false)}
          onDiscardDraft={handleCancelDraft}
        />
      ) : (
        <MapViewDesktopLayout mapCanvas={mapCanvas} sidebar={sidebar} draftPanel={draftPanel} />
      )}

      {savedNotice.notice && (
        <SavedEventToast
          key={savedNotice.notice.id}
          eventName={savedNotice.notice.event.name}
          isHiddenByFilters={savedNotice.notice.isHiddenByFilters}
          onShow={handleShowSavedEvent}
          onDismiss={savedNotice.dismiss}
        />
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
