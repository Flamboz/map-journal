import { describe, expect, it } from "vitest";
import { formatEventDateRange } from "./dates";

describe("formatEventDateRange", () => {
  it("writes dates with a month name so day and month can't be confused", () => {
    expect(formatEventDateRange("2026-06-10", null)).toBe("10 Jun 2026");
    expect(formatEventDateRange("2026-07-14", "2026-07-17")).toBe("14 Jul 2026 – 17 Jul 2026");
    expect(formatEventDateRange(null, null)).toBe("");
  });
});
