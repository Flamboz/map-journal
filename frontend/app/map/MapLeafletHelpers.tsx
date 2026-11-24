import { useEffect } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";
import type { CenterState, Coordinates } from "./mapViewTypes";

export type FitBoundsRequest = {
  bounds: LatLngBoundsExpression;
  requestId: number;
};

type MapEventsHandlerProps = {
  onClick: (coords: Coordinates) => void;
  onMoveEnd: (position: Coordinates & { zoom: number }) => void;
};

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

export function MapEventsHandler({ onClick, onMoveEnd }: MapEventsHandlerProps) {
  const map = useMapEvents({
    click(event) {
      onClick({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
    moveend() {
      const center = map.getCenter().wrap();
      onMoveEnd({ lat: center.lat, lng: center.lng, zoom: map.getZoom() });
    },
  });

  return null;
}
