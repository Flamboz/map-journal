"use client";

import type { ReactNode } from "react";

type MapViewDesktopLayoutProps = {
  mapCanvas: ReactNode;
  sidebar: ReactNode;
  draftPanel: ReactNode;
};

export function MapViewDesktopLayout({ mapCanvas, sidebar, draftPanel }: MapViewDesktopLayoutProps) {
  return (
    <div className="flex h-full">
      {sidebar}

      <div className="h-full flex-1 p-4 lg:p-5">
        <div className="relative h-full overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--border-soft)] shadow-[var(--shadow-soft)]">
          {mapCanvas}
        </div>
      </div>

      <div className="h-full w-[23rem] min-w-[23rem] border-l border-[color:var(--border-soft)] bg-[color:var(--paper-muted)] p-4 xl:w-[26rem] xl:min-w-[26rem]">
        {draftPanel}
      </div>
    </div>
  );
}
