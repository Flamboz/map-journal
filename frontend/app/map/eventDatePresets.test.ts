import { describe, expect, it } from "vitest";
import { DatePreset, describeDateRange, findDatePreset, getDatePresetRange } from "./eventDatePresets";

const TODAY = new Date(2026, 1, 14); // 14 Feb 2026, local time

describe("eventDatePresets", () => {
  it("covers whole calendar periods", () => {
    expect(getDatePresetRange(DatePreset.ThisMonth, TODAY)).toEqual({ dateFrom: "2026-02-01", dateTo: "2026-02-28" });
    expect(getDatePresetRange(DatePreset.ThisYear, TODAY)).toEqual({ dateFrom: "2026-01-01", dateTo: "2026-12-31" });
    expect(getDatePresetRange(DatePreset.LastYear, TODAY)).toEqual({ dateFrom: "2025-01-01", dateTo: "2025-12-31" });
  });

  it("recognises a preset range and treats anything else as hand-picked", () => {
    expect(findDatePreset({ dateFrom: "2025-01-01", dateTo: "2025-12-31" }, TODAY)).toBe(DatePreset.LastYear);
    expect(findDatePreset({ dateFrom: "2025-01-01", dateTo: "2025-12-30" }, TODAY)).toBeNull();
    expect(findDatePreset({ dateFrom: "", dateTo: "" }, TODAY)).toBeNull();
  });

  it("describes a date filter for its chip", () => {
    expect(describeDateRange({ dateFrom: "2026-01-01", dateTo: "2026-12-31" }, TODAY)).toBe("This year");
    expect(describeDateRange({ dateFrom: "2026-03-01", dateTo: "2026-03-10" }, TODAY)).toBe("1 Mar 2026 – 10 Mar 2026");
    expect(describeDateRange({ dateFrom: "2026-03-01", dateTo: "" }, TODAY)).toBe("From 1 Mar 2026");
    expect(describeDateRange({ dateFrom: "", dateTo: "2026-03-10" }, TODAY)).toBe("Until 10 Mar 2026");
    expect(describeDateRange({ dateFrom: "", dateTo: "" }, TODAY)).toBeNull();
  });
});
