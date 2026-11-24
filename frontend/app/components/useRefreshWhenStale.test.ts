import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MEDIA_LINK_REFRESH_AFTER_MS, useRefreshWhenStale } from "./useRefreshWhenStale";

describe("useRefreshWhenStale", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("refreshes only when the page comes back after the media links went stale", () => {
    vi.useFakeTimers();
    const onRefresh = vi.fn();
    renderHook(() => useRefreshWhenStale(onRefresh));

    window.dispatchEvent(new Event("focus"));
    expect(onRefresh).not.toHaveBeenCalled();

    vi.setSystemTime(Date.now() + MEDIA_LINK_REFRESH_AFTER_MS + 1);
    window.dispatchEvent(new Event("focus"));
    window.dispatchEvent(new Event("focus"));

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
