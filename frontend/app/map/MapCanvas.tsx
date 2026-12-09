"use client";

import { useMemo } from "react";
import { MapContainer, Marker, TileLayer, ZoomControl } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import {
  createClusterIcon,
  createHighlightedMarkerIcon,
  createMarkerIconWithCount,
  DRAFT_MARKER_ICON,
  MAP_MAX_ZOOM,
  MARKER_ICON,
} from "./mapViewConstants";
import { FitBounds, type FitBoundsRequest, MapEventsHandler, RecenterMap } from "./MapLeafletHelpers";
import { getMarkerLabel, type MapEventGroup } from "./mapViewHelpers";
import type { CenterState, Coordinates } from "./mapViewTypes";

// One stack of map buttons, drawn like Leaflet's zoom buttons (styled in globals.css) so all map controls match.
const MAP_CONTROL_STACK_CLASS =
  "absolute bottom-8 right-3 z-[1000] flex flex-col divide-y divide-[color:var(--border-soft)] overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] shadow-md";
const MAP_CONTROL_BUTTON_CLASS =
  "inline-flex h-9 w-9 items-center justify-center text-slate-700 transition hover:bg-[color:var(--paper-muted)] disabled:cursor-wait pointer-coarse:h-11 pointer-coarse:w-11";

type DraftCoordinates = {
  lat: number;
  lng: number;
};

type MapCanvasProps = {
  centerState: CenterState;
  groupedEvents: MapEventGroup[];
  /** The event "Show on map" opened; its pin is drawn highlighted. */
  highlightedEventId?: string | null;
  draftPosition: DraftCoordinates | null;
  eventsVersion: number;
  fitBoundsRequest: FitBoundsRequest | null;
  eventsError?: boolean;
  globalError?: string | null;
  isFullscreen: boolean;
  isFullscreenSupported?: boolean;
  isLocating?: boolean;
  locationError?: string | null;
  onMapClick: (coords: DraftCoordinates) => void;
  onMapMoveEnd: (position: Coordinates & { zoom: number }) => void;
  onShowAllEvents: () => void;
  onOpenGroup: (groupIndex: number) => void;
  onToggleFullscreen: () => void;
  onLocate: () => void;
};

export function MapCanvas({
  centerState,
  groupedEvents,
  highlightedEventId = null,
  draftPosition,
  eventsVersion,
  fitBoundsRequest,
  eventsError = false,
  globalError = null,
  isFullscreen,
  isFullscreenSupported = true,
  isLocating = false,
  locationError = null,
  onMapClick,
  onMapMoveEnd,
  onShowAllEvents,
  onOpenGroup,
  onToggleFullscreen,
  onLocate,
}: MapCanvasProps) {
  const markers = useMemo(
    () =>
      groupedEvents.map((group) => {
        const label = getMarkerLabel(group);
        const isHighlighted = highlightedEventId !== null && group.events.some((event) => event.id === highlightedEventId);
        const icon = isHighlighted
          ? createHighlightedMarkerIcon(group.events.length, label)
          : group.events.length > 1
            ? createMarkerIconWithCount(group.events.length, label)
            : MARKER_ICON;
        return { group, label, icon, isHighlighted };
      }),
    [groupedEvents, highlightedEventId],
  );

  return (
    <>
      <MapContainer center={centerState.center} zoom={centerState.zoom} className="h-full w-full" scrollWheelZoom zoomControl={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={MAP_MAX_ZOOM}
        />
        <ZoomControl position="bottomleft" />
        <RecenterMap center={centerState.center} zoom={centerState.zoom} />
        <MapEventsHandler onClick={onMapClick} onMoveEnd={onMapMoveEnd} />
        <FitBounds request={fitBoundsRequest} />
        <MarkerClusterGroup key={eventsVersion} iconCreateFunction={createClusterIcon}>
          {markers.map(({ group, label, icon, isHighlighted }, groupIndex) => {
            return (
              <Marker
                key={group.id}
                position={[group.lat, group.lng]}
                icon={icon}
                zIndexOffset={isHighlighted ? 1000 : 0}
                title={label}
                alt={label}
                eventHandlers={{
                  click: () => onOpenGroup(groupIndex),
                }}
              />
            );
          })}
        </MarkerClusterGroup>
        {draftPosition && (
          <Marker
            position={[draftPosition.lat, draftPosition.lng]}
            icon={DRAFT_MARKER_ICON}
            title="New event location"
            alt="New event location"
            keyboard={false}
          />
        )}
      </MapContainer>

      <div className={MAP_CONTROL_STACK_CLASS}>
        {groupedEvents.length > 0 && (
          <button
            type="button"
            aria-label="Show all events"
            title="Show all events"
            onClick={onShowAllEvents}
            className={MAP_CONTROL_BUTTON_CLASS}
          >
            <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              <circle cx="12" cy="12" r="2" fill="currentColor" />
            </svg>
          </button>
        )}

        <button
          type="button"
          aria-label="Go to current location"
          title="Current location"
          onClick={onLocate}
          disabled={isLocating}
          aria-busy={isLocating}
          className={MAP_CONTROL_BUTTON_CLASS}
        >
          <svg aria-hidden="true" className={`h-4 w-4 ${isLocating ? "animate-pulse" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="2" fill="currentColor" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
        </button>

        {isFullscreenSupported && (
          <button
            type="button"
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            onClick={onToggleFullscreen}
            className={MAP_CONTROL_BUTTON_CLASS}
          >
            {isFullscreen ? (
              <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
              </svg>
            ) : (
              <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8V5a2 2 0 0 1 2-2h3" />
                <path d="M16 3h3a2 2 0 0 1 2 2v3" />
                <path d="M21 16v3a2 2 0 0 1-2 2h-3" />
                <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
              </svg>
            )}
          </button>
        )}
      </div>

      {locationError && (
        <div
          role="status"
          className="pointer-events-none absolute bottom-8 right-16 z-[1000] max-w-[calc(100%-5rem)] rounded-[var(--radius-md)] bg-black/75 px-3 py-1.5 text-sm text-white pointer-coarse:right-[4.5rem]"
        >
          {locationError}
        </div>
      )}

      {eventsError && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-16 z-[1000] w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-[var(--radius-md)] bg-black/75 px-4 py-2 text-center text-sm text-white"
        >
          Unable to load events.
        </div>
      )}

      {globalError && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-28 z-[1000] w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-[var(--radius-md)] bg-black/75 px-4 py-2 text-center text-sm text-white"
        >
          {globalError}
        </div>
      )}
    </>
  );
}
