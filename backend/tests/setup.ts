import { afterEach, beforeEach, vi } from "vitest";

beforeEach(() => {
  vi.restoreAllMocks();
  // Tests never reach the real geocoder: a slow upstream made them time out.
  // A test that needs a geocoder response stubs fetch itself.
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network access is disabled in tests")));
});

afterEach(() => {
  vi.unstubAllGlobals();
});
