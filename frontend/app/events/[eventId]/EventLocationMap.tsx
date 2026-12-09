"use client";

import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { MARKER_ICON } from "../../map/mapViewConstants";

type EventLocationMapProps = {
  lat: number;
  lng: number;
};

const PREVIEW_ZOOM = 15;

/** A small still map of the event's pin. It takes no input; the link laid over it opens the full map. */
export default function EventLocationMap({ lat, lng }: EventLocationMapProps) {
  return (
    <MapContainer
      center={[lat, lng]}
      zoom={PREVIEW_ZOOM}
      className="h-full w-full"
      dragging={false}
      touchZoom={false}
      doubleClickZoom={false}
      scrollWheelZoom={false}
      boxZoom={false}
      keyboard={false}
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={[lat, lng]} icon={MARKER_ICON} interactive={false} keyboard={false} />
    </MapContainer>
  );
}
