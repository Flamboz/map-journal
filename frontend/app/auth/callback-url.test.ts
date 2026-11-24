import { describe, expect, it } from "vitest";
import { getSafeCallbackUrl } from "./callback-url";

describe("getSafeCallbackUrl", () => {
  it("strips the basePath that next-auth puts in callbackUrl", () => {
    expect(getSafeCallbackUrl("/map-journal/timeline")).toBe("/timeline");
    expect(getSafeCallbackUrl("/map-journal")).toBe("/");
    expect(getSafeCallbackUrl(`${window.location.origin}/map-journal/events/1?edit=true`)).toBe("/events/1?edit=true");
  });

  it("keeps in-app paths without the basePath", () => {
    expect(getSafeCallbackUrl("/timeline")).toBe("/timeline");
    expect(getSafeCallbackUrl("/map-journalx")).toBe("/map-journalx");
  });

  it("rejects off-site destinations", () => {
    expect(getSafeCallbackUrl("//evil.example")).toBe("/");
    expect(getSafeCallbackUrl("/\\evil.example")).toBe("/");
    expect(getSafeCallbackUrl("https://evil.example/map-journal")).toBe("/");
    expect(getSafeCallbackUrl(null)).toBe("/");
  });
});
