import { describe, expect, it } from "vitest";
import { makeMapEvent } from "../../test/fixtures";
import { formatShortAddress, getMarkerLabel, groupEventsByDistance, isInsideBounds } from "./mapViewHelpers";

const METERS_PER_DEGREE_LATITUDE = 111_320;

function eventMetersNorth(id: string, meters: number) {
  return makeMapEvent({ id, lat: 50 + meters / METERS_PER_DEGREE_LATITUDE, lng: 30 });
}

describe("groupEventsByDistance", () => {
  it("puts events within the radius of a pin's first event on that pin, at its position", () => {
    const groups = groupEventsByDistance(
      [eventMetersNorth("anchor", 0), eventMetersNorth("near", 15), eventMetersNorth("far", 100)],
      20,
    );

    expect(groups.map((group) => group.events.map((event) => event.id))).toEqual([["anchor", "near"], ["far"]]);
    expect(groups[0].lat).toBe(50);
  });

  it("does not chain events that are only close to another member of the pin", () => {
    const groups = groupEventsByDistance(
      [eventMetersNorth("anchor", 0), eventMetersNorth("near", 15), eventMetersNorth("chained", 30)],
      20,
    );

    expect(groups.map((group) => group.events.map((event) => event.id))).toEqual([["anchor", "near"], ["chained"]]);
  });
});

describe("formatShortAddress", () => {
  it("joins street, number, city and country", () => {
    expect(formatShortAddress({ road: "Main Street", house_number: "10", town: "Lutsk", country: "Ukraine" })).toBe(
      "Main Street, 10, Lutsk, Ukraine",
    );
  });

  it("returns null when there is nothing to show", () => {
    expect(formatShortAddress(null)).toBeNull();
    expect(formatShortAddress({})).toBeNull();
  });
});

describe("getMarkerLabel", () => {
  it("names the event, or counts and lists the events on a shared pin", () => {
    const single = { id: "g1", lat: 50, lng: 30, events: [makeMapEvent({ name: "Lake Synevyr" })] };
    const shared = {
      id: "g2",
      lat: 50,
      lng: 30,
      events: [makeMapEvent({ id: "1", name: "Jazz" }), makeMapEvent({ id: "2", name: "Cafe" })],
    };

    expect(getMarkerLabel(single)).toBe("Lake Synevyr");
    expect(getMarkerLabel(shared)).toBe("2 events: Jazz, Cafe");
  });
});

describe("isInsideBounds", () => {
  const kyiv = { lat: 50.45, lng: 30.52 };

  it("tells points inside the visible area from those outside", () => {
    const aroundKyiv = { south: 50, west: 30, north: 51, east: 31 };
    expect(isInsideBounds(kyiv, aroundKyiv)).toBe(true);
    expect(isInsideBounds({ lat: 49.84, lng: 24.03 }, aroundKyiv)).toBe(false);
  });

  it("handles an area across the date line and a map panned around the world", () => {
    expect(isInsideBounds({ lat: 0, lng: 179.5 }, { south: -1, west: 179, north: 1, east: 181 })).toBe(true);
    expect(isInsideBounds({ lat: 0, lng: -179.5 }, { south: -1, west: 179, north: 1, east: 181 })).toBe(true);
    expect(isInsideBounds(kyiv, { south: 50, west: 390, north: 51, east: 391 })).toBe(true);
  });
});
