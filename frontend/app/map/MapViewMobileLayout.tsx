"use client";

import type { ReactNode } from "react";

type MapViewMobileLayoutProps = {
  mapCanvas: ReactNode;
  sidebar: ReactNode;
  draftPanel: ReactNode;
  hasDraft: boolean;
  isSidebarOpen: boolean;
  isDraftOpen: boolean;
  onOpenSidebar: () => void;
  onCloseSidebar: () => void;
  onOpenDraft: () => void;
  onCloseDraft: () => void;
};

export function MapViewMobileLayout({
  mapCanvas,
  sidebar,
  draftPanel,
  hasDraft,
  isSidebarOpen,
  isDraftOpen,
  onOpenSidebar,
  onCloseSidebar,
  onOpenDraft,
  onCloseDraft,
}: MapViewMobileLayoutProps) {
  return (
    <>
      <button
        type="button"
        className="absolute left-3 top-3 z-[1200] rounded-full border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-700 shadow"
        onClick={onOpenSidebar}
      >
        Filters
      </button>

      {hasDraft && !isDraftOpen && (
        <button
          type="button"
          className="absolute right-3 top-3 z-[1200] rounded-full border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-700 shadow"
          onClick={onOpenDraft}
        >
          Draft
        </button>
      )}

      {isSidebarOpen && (
        <div className="absolute inset-0 z-[1190] bg-[color:var(--topbar-bg)]/35" onClick={onCloseSidebar} aria-hidden="true" />
      )}

      <div
        className={`absolute left-0 top-0 z-[1200] h-full w-[90%] max-w-[24rem] transition-transform duration-300 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Mobile filters drawer"
        inert={!isSidebarOpen}
      >
        <button
          type="button"
          aria-label="Close filters panel"
          title="Close"
          className="absolute right-3 top-3 z-[1210] inline-flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] text-slate-700 transition hover:bg-[color:var(--paper-muted)]"
          onClick={onCloseSidebar}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        {sidebar}
      </div>

      <div className="h-full">{mapCanvas}</div>

      <div
        className={`pointer-events-none absolute inset-y-0 right-0 z-[1300] h-full w-[90%] max-w-[24rem] transition-transform duration-300 ${
          hasDraft && isDraftOpen ? "translate-x-0" : "translate-x-full"
        }`}
        inert={!(hasDraft && isDraftOpen)}
      >
        <div className="pointer-events-auto relative h-full overflow-y-auto rounded-l-[var(--radius-lg)] border-l border-[color:var(--border-soft)] bg-[color:var(--paper-muted)] p-4">
          <button
            type="button"
            aria-label="Close draft panel"
            title="Close"
            className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] text-slate-700 transition hover:bg-[color:var(--paper-muted)]"
            onClick={onCloseDraft}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
          {draftPanel}
        </div>
      </div>
    </>
  );
}
