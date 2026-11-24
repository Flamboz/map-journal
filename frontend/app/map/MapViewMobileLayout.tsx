"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "../components/icons";

type MapViewMobileLayoutProps = {
  mapCanvas: ReactNode;
  sidebar: ReactNode;
  draftPanel: ReactNode;
  hasDraft: boolean;
  isDraftDirty: boolean;
  activeFilterCount: number;
  isSidebarOpen: boolean;
  isDraftOpen: boolean;
  onOpenSidebar: () => void;
  onCloseSidebar: () => void;
  onOpenDraft: () => void;
  onCloseDraft: () => void;
  onDiscardDraft: () => void;
};

const MAP_PILL_BUTTON_CLASS =
  "absolute top-3 z-[1200] min-h-11 rounded-full border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-4 text-xs font-semibold uppercase tracking-wide text-slate-700 shadow";

const DRAWER_CLOSE_BUTTON_CLASS =
  "pointer-events-auto absolute right-5 top-5 z-[1210] inline-flex h-11 w-11 items-center justify-center rounded-full border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] text-slate-700 shadow-sm transition hover:bg-[color:var(--paper-muted)]";

function ChevronIcon({ path }: { path: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

export function MapViewMobileLayout({
  mapCanvas,
  sidebar,
  draftPanel,
  hasDraft,
  isDraftDirty,
  activeFilterCount,
  isSidebarOpen,
  isDraftOpen,
  onOpenSidebar,
  onCloseSidebar,
  onOpenDraft,
  onCloseDraft,
  onDiscardDraft,
}: MapViewMobileLayoutProps) {
  const isDraftVisible = hasDraft && isDraftOpen;
  const sidebarCloseRef = useRef<HTMLButtonElement>(null);
  const draftCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isSidebarOpen) {
      sidebarCloseRef.current?.focus({ preventScroll: true });
    }
  }, [isSidebarOpen]);

  useEffect(() => {
    if (isDraftVisible) {
      draftCloseRef.current?.focus({ preventScroll: true });
    }
  }, [isDraftVisible]);

  return (
    <>
      <button
        type="button"
        className={`${MAP_PILL_BUTTON_CLASS} left-3`}
        aria-label={activeFilterCount > 0 ? `Filters, ${activeFilterCount} active` : "Filters"}
        onClick={onOpenSidebar}
      >
        {activeFilterCount > 0 ? `Filters · ${activeFilterCount}` : "Filters"}
      </button>

      {hasDraft && !isDraftOpen && (
        <div className="absolute right-3 top-3 z-[1200] flex items-center gap-2">
          <button
            type="button"
            className="min-h-11 rounded-full bg-[color:var(--accent-primary)] px-4 text-sm font-semibold text-white shadow"
            onClick={onOpenDraft}
          >
            {isDraftDirty ? "Continue draft" : "Add event here"}
          </button>
          {!isDraftDirty && (
            <button
              type="button"
              aria-label="Remove pin"
              title="Remove pin"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] text-slate-700 shadow"
              onClick={onDiscardDraft}
            >
              <CloseIcon />
            </button>
          )}
        </div>
      )}

      {isSidebarOpen && (
        <div className="absolute inset-0 z-[1190] bg-[color:var(--topbar-bg)]/35" onClick={onCloseSidebar} aria-hidden="true" />
      )}

      <div
        role="dialog"
        aria-label="Search and filter events"
        className={`absolute left-0 top-0 z-[1200] h-full w-[90%] max-w-[24rem] transition-transform duration-300 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        inert={!isSidebarOpen}
      >
        <button
          ref={sidebarCloseRef}
          type="button"
          aria-label="Close filters panel"
          title="Close"
          className={DRAWER_CLOSE_BUTTON_CLASS}
          onClick={onCloseSidebar}
        >
          <ChevronIcon path="M15 18l-6-6 6-6" />
        </button>
        {sidebar}
      </div>

      <div className="h-full">{mapCanvas}</div>

      <div
        role="dialog"
        aria-label="New event"
        className={`pointer-events-none absolute inset-y-0 right-0 z-[1300] h-full w-[90%] max-w-[24rem] transition-transform duration-300 ${
          isDraftVisible ? "translate-x-0" : "translate-x-full"
        }`}
        inert={!isDraftVisible}
      >
        <button
          ref={draftCloseRef}
          type="button"
          aria-label="Close draft panel"
          title="Close"
          className={DRAWER_CLOSE_BUTTON_CLASS}
          onClick={onCloseDraft}
        >
          <ChevronIcon path="M9 18l6-6-6-6" />
        </button>
        <div className="pointer-events-auto h-full overflow-y-auto overscroll-contain rounded-l-[var(--radius-lg)] border-l border-[color:var(--border-soft)] bg-[color:var(--paper-muted)] p-4">
          {draftPanel}
        </div>
      </div>
    </>
  );
}
