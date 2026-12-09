import { useEffect, useRef } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import type { LatLngBoundsExpression, Map as LeafletMap } from "leaflet";
import type { CenterState, Coordinates, MapBounds } from "./mapViewTypes";

export type FitBoundsRequest = {
  bounds: LatLngBoundsExpression;
  requestId: number;
};

type MapEventsHandlerProps = {
  onClick: (coords: Coordinates) => void;
  /** After a pan or zoom; used to remember where the person left the map. */
  onMoveEnd: (position: Coordinates & { zoom: number }) => void;
  /** The visible area, once when the map appears and after every move. */
  onBoundsChange: (bounds: MapBounds) => void;
};

function readBounds(map: LeafletMap): MapBounds {
  const bounds = map.getBounds();
  return { south: bounds.getSouth(), west: bounds.getWest(), north: bounds.getNorth(), east: bounds.getEast() };
}

export function RecenterMap({ center, zoom }: CenterState) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, zoom);
  }, [map, center, zoom]);

  return null;
}

export function FitBounds({ request }: { request: FitBoundsRequest | null }) {
  const map = useMap();

  useEffect(() => {
    if (request) {
      map.fitBounds(request.bounds, { padding: [48, 48], maxZoom: 15 });
    }
  }, [map, request]);

  return null;
}

export function MapEventsHandler({ onClick, onMoveEnd, onBoundsChange }: MapEventsHandlerProps) {
  const map = useMap();
  const lastReportedBoundsRef = useRef("");

  function reportBoundsIfChanged() {
    const bounds = readBounds(map);
    const key = JSON.stringify(bounds);
    if (key !== lastReportedBoundsRef.current) {
      lastReportedBoundsRef.current = key;
      onBoundsChange(bounds);
    }
  }

  useMapEvents({
    click(event) {
      onClick({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
    moveend() {
      const center = map.getCenter().wrap();
      onMoveEnd({ lat: center.lat, lng: center.lng, zoom: map.getZoom() });
      reportBoundsIfChanged();
    },
  });

  // useMapEvents re-binds its listeners on every render, so a view change made by a sibling's effect
  // (RecenterMap) can fire moveend while nothing listens. Checking after each render catches those.
  useEffect(() => {
    map.whenReady(reportBoundsIfChanged);
  });

  return null;
}
