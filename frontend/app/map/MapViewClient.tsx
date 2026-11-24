"use client";

import dynamic from "next/dynamic";

const DynamicMapView = dynamic(() => import("./MapView"), { ssr: false });

type MapViewClientProps = {
  initialError?: string | null;
  focusEventId?: string | null;
};

export default function MapViewClient({ initialError = null, focusEventId = null }: MapViewClientProps) {
  return <DynamicMapView initialError={initialError} focusEventId={focusEventId} />;
}