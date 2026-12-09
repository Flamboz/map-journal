"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ButtonVariant, buttonClassName } from "../components/Button";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, FilterIcon } from "../components/icons";
import { IconButton, IconButtonVariant } from "../components/IconButton";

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

// Lined up with the sheet title, which starts at the card padding.
const DRAWER_CLOSE_BUTTON_CLASS = "pointer-events-auto absolute right-3 top-3 z-[1210]";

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
        className={buttonClassName({ variant: ButtonVariant.Secondary, className: "absolute left-3 top-3 z-[1200] shadow-md" })}
        aria-label={activeFilterCount > 0 ? `Filters, ${activeFilterCount} active` : "Filters"}
        onClick={onOpenSidebar}
      >
        <FilterIcon className="h-4 w-4" />
        Filters
        {activeFilterCount > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[color:var(--accent-primary)] px-1.5 text-xs text-white">
            {activeFilterCount}
          </span>
        )}
      </button>

      {hasDraft && !isDraftOpen && (
        <div className="absolute right-3 top-3 z-[1200] flex items-center gap-2">
          <button
            type="button"
            className={buttonClassName({ variant: ButtonVariant.Primary, className: "shadow-md" })}
            onClick={onOpenDraft}
          >
            {isDraftDirty ? "Continue draft" : "Add event here"}
          </button>
          {!isDraftDirty && (
            <IconButton aria-label="Remove pin" title="Remove pin" onClick={onDiscardDraft}>
              <CloseIcon />
            </IconButton>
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
        <IconButton
          ref={sidebarCloseRef}
          aria-label="Close filters panel"
          title="Close"
          variant={IconButtonVariant.Surface}
          className={DRAWER_CLOSE_BUTTON_CLASS}
          onClick={onCloseSidebar}
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </IconButton>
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
        <IconButton
          ref={draftCloseRef}
          aria-label="Close draft panel"
          title="Close"
          variant={IconButtonVariant.Surface}
          className={DRAWER_CLOSE_BUTTON_CLASS}
          onClick={onCloseDraft}
        >
          <ChevronRightIcon className="h-5 w-5" />
        </IconButton>
        <div className="pointer-events-auto h-full overflow-y-auto overscroll-contain rounded-l-[var(--radius-lg)] border-l border-[color:var(--border-soft)] bg-[color:var(--paper-surface)]">
          {draftPanel}
        </div>
      </div>
    </>
  );
}
