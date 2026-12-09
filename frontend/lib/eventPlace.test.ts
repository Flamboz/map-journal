import { describe, expect, it } from "vitest";
import { formatEventPlace, getPlaceOptions } from "./eventPlace";

describe("formatEventPlace", () => {
  it("names the place inside the city, or just the city", () => {
    expect(formatEventPlace({ place: "Podil", city: "Kyiv" })).toBe("Podil, Kyiv");
    expect(formatEventPlace({ place: "", city: "Kyiv" })).toBe("Kyiv");
    expect(formatEventPlace({ place: "", city: "" })).toBe("");
  });
});

describe("getPlaceOptions", () => {
  it("lists cities with their event counts, most-visited first", () => {
    const events = [{ city: "Lviv" }, { city: "Kyiv" }, { city: "Kyiv" }, { city: "" }, { city: "Odesa" }];

    expect(getPlaceOptions(events)).toEqual([
      { city: "Kyiv", count: 2 },
      { city: "Lviv", count: 1 },
      { city: "Odesa", count: 1 },
    ]);
  });
});
