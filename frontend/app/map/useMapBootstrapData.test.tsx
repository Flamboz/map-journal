import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WORLD_CENTER, WORLD_ZOOM } from "./mapViewConstants";
import { useMapBootstrapData } from "./useMapBootstrapData";
import { fetchLastMapPosition, fetchUserEvents } from "../../lib/api";
import { ApiClientError } from "../../lib/api/errors";
import { signOutToSignIn } from "../../lib/signOutToSignIn";

vi.mock("../../lib/api", () => ({
  fetchLastMapPosition: vi.fn(),
  fetchUserEvents: vi.fn(),
}));

vi.mock("../../lib/signOutToSignIn", () => ({
  signOutToSignIn: vi.fn(),
}));

describe("useMapBootstrapData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchLastMapPosition).mockResolvedValue({ lat: 51.5, lng: -0.09, zoom: 12 });
    vi.mocked(fetchUserEvents).mockResolvedValue([]);
  });

  it("loads position and events for authenticated user", async () => {
    const { result } = renderHook(() =>
      useMapBootstrapData({ status: "authenticated", authToken: "token-1", initialError: null }),
    );

    await waitFor(() => {
      expect(fetchLastMapPosition).toHaveBeenCalledWith("token-1");
      expect(fetchUserEvents).toHaveBeenCalledWith("token-1");
      expect(result.current.centerState).toEqual({ center: [51.5, -0.09], zoom: 12 });
      expect(result.current.events).toEqual([]);
      expect(result.current.eventsError).toBe(false);
    });
  });

  it("falls back to world defaults and marks event load failure", async () => {
    vi.mocked(fetchLastMapPosition).mockRejectedValue(new Error("nope"));
    vi.mocked(fetchUserEvents).mockRejectedValue(new Error("network"));

    const { result } = renderHook(() =>
      useMapBootstrapData({ status: "authenticated", authToken: "token-1", initialError: null }),
    );

    await waitFor(() => {
      expect(result.current.centerState).toEqual({ center: WORLD_CENTER, zoom: WORLD_ZOOM });
      expect(result.current.events).toEqual([]);
      expect(result.current.eventsError).toBe(true);
    });
  });

  it("signs the user out when the server rejects their session", async () => {
    vi.mocked(fetchUserEvents).mockRejectedValue(new ApiClientError("EVENTS_FETCH_FAILED", { status: 401 }));

    const { result } = renderHook(() =>
      useMapBootstrapData({ status: "authenticated", authToken: "token-1", initialError: null }),
    );

    await waitFor(() => {
      expect(signOutToSignIn).toHaveBeenCalledTimes(1);
    });
    expect(result.current.eventsError).toBe(false);
  });

  it("does not call user-scoped loaders when unauthenticated", async () => {
    const { result } = renderHook(() =>
      useMapBootstrapData({ status: "unauthenticated", authToken: null, initialError: "x" }),
    );

    await waitFor(() => {
      expect(result.current.globalError).toBe("x");
    });

    expect(fetchLastMapPosition).not.toHaveBeenCalled();
    expect(fetchUserEvents).not.toHaveBeenCalled();
  });
});
