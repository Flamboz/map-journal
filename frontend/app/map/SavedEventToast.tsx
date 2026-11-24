"use client";

import { useEffect } from "react";

const TOAST_DURATION_MS = 6000;

type SavedEventToastProps = {
  eventName: string;
  isHiddenByFilters: boolean;
  onShow: () => void;
  onDismiss: () => void;
};

export function SavedEventToast({ eventName, isHiddenByFilters, onShow, onDismiss }: SavedEventToastProps) {
  useEffect(() => {
    const timeoutId = window.setTimeout(onDismiss, TOAST_DURATION_MS);
    return () => window.clearTimeout(timeoutId);
  }, [onDismiss]);

  return (
    <div
      role="status"
      className="absolute bottom-6 left-1/2 z-[1250] flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-full bg-[color:var(--topbar-bg)] py-1.5 pl-4 pr-1.5 text-sm text-white shadow-lg"
    >
      <span className="truncate">
        Saved “{eventName}”{isHiddenByFilters ? ". Your filters hide it." : ""}
      </span>
      <button
        type="button"
        onClick={onShow}
        className="min-h-9 shrink-0 rounded-full bg-white/15 px-3 font-semibold hover:bg-white/25 pointer-coarse:min-h-11"
      >
        {isHiddenByFilters ? "Clear filters and show" : "Show"}
      </button>
    </div>
  );
}
