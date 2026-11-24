import { describe, expect, it } from "vitest";
import {
  countActiveSearchFilters,
  hasActiveSearchFilters,
  readSearchFiltersFromUrl,
  writeSearchFiltersToUrl,
} from "./eventSearchFilters";

describe("hasActiveSearchFilters", () => {
  it("is false for empty filters", () => {
    expect(hasActiveSearchFilters({ labels: [] })).toBe(false);
    expect(hasActiveSearchFilters({ labels: ["Cafe"] })).toBe(true);
  });
});

describe("search filters in the URL", () => {
  it("round-trips filters and keeps unrelated parameters", () => {
    const filters = { search: "coffee", dateFrom: "2026-01-01", labels: ["Cafe", "Museum"], visitCompany: "Solo" };

    const params = new URLSearchParams("event=abc");
    writeSearchFiltersToUrl(params, filters);

    expect(params.get("event")).toBe("abc");
    expect(readSearchFiltersFromUrl(params)).toEqual({ ...filters, dateTo: undefined });

    writeSearchFiltersToUrl(params, null);
    expect(params.toString()).toBe("event=abc");
  });

  it("counts a date range as one filter and each label separately", () => {
    expect(countActiveSearchFilters({ dateFrom: "2026-01-01", dateTo: "2026-02-01", labels: ["Cafe", "Lake"] })).toBe(3);
  });
});
