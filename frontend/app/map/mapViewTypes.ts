import type { LatLngExpression } from "leaflet";

export type Coordinates = {
  lat: number;
  lng: number;
};

export type CenterState = {
  center: LatLngExpression;
  zoom: number;
};

export type DraftSaveStatus =
  | {
      phase: "creating";
      totalFiles: number;
    }
  | {
      phase: "uploading";
      totalFiles: number;
      completedFiles: number;
      currentFileName: string;
      progressPercent: number;
    };

export type MapBounds = {
  south: number;
  west: number;
  north: number;
  east: number;
};
