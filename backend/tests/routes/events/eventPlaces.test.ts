import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestAppContext, TestAppContext } from "../../utils/testApp";
import { createEvent, registerUser } from "../../utils/factories";

function stubGeocoder(address: Record<string, string>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ address, display_name: Object.values(address).join(", ") })),
  );
}

describe("event places", () => {
  let context: TestAppContext;

  beforeEach(async () => {
    context = await createTestAppContext();
  });

  afterEach(async () => {
    await context.cleanup();
  });

  async function createThroughApi(authHeaders: Record<string, string>, name: string) {
    const response = await context.app.inject({
      method: "POST",
      url: "/events",
      headers: authHeaders,
      payload: { name, startDate: "2026-03-10", lat: 50.4651, lng: 30.5163 },
    });
    expect(response.statusCode).toBe(201);
    return response.json().event as { id: string; city: string; place: string };
  }

  it("stores the street and building number next to the city when an event is created", async () => {
    const { authHeaders } = await registerUser(context, "places@example.com");
    stubGeocoder({ road: "Olenivska Street", house_number: "9", suburb: "Podil", city: "Kyiv", country: "Ukraine" });

    const event = await createThroughApi(authHeaders, "Brunch");

    expect(event).toMatchObject({ city: "Kyiv", place: "Olenivska Street, 9" });
  });

  it("uses the street alone, then the area off the street grid, and never repeats the city", async () => {
    const { authHeaders } = await registerUser(context, "places-street@example.com");
    stubGeocoder({ road: "Olenivska Street", city: "Kyiv" });
    expect(await createThroughApi(authHeaders, "Street")).toMatchObject({ place: "Olenivska Street" });

    stubGeocoder({ suburb: "Podil", city: "Kyiv" });
    expect(await createThroughApi(authHeaders, "Park")).toMatchObject({ place: "Podil" });

    stubGeocoder({ suburb: "Kyiv", city: "Kyiv" });
    expect(await createThroughApi(authHeaders, "City only")).toMatchObject({ city: "Kyiv", place: "" });
  });

  it("finds events by place or city in the text search, and filters by city", async () => {
    const { authHeaders } = await registerUser(context, "places-search@example.com");
    stubGeocoder({ suburb: "Podil", city: "Kyiv" });
    await createThroughApi(authHeaders, "Brunch");
    stubGeocoder({ suburb: "Rynok", city: "Lviv" });
    await createThroughApi(authHeaders, "Coffee");

    const search = async (query: string) =>
      (await context.app.inject({ method: "GET", url: `/events?${query}`, headers: authHeaders })).json().events.map(
        (event: { name: string }) => event.name,
      );

    expect(await search("search=podil")).toEqual(["Brunch"]);
    expect(await search("search=LVIV")).toEqual(["Coffee"]);
    expect(await search("places=Lviv")).toEqual(["Coffee"]);
    expect((await search("places=Kyiv,Lviv")).sort()).toEqual(["Brunch", "Coffee"]);
  });

  it("looks up places for events saved before places existed, once, and retries failed lookups later", async () => {
    const { userId } = await registerUser(context, "places-backfill@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Old event", lat: 49.8419, lng: 24.0315 });
    const readPlace = async () =>
      context.get<{ place: string | null; city: string | null }>("SELECT place, city FROM events WHERE id = ?", [eventId]);
    expect((await readPlace())?.place).toBeNull();

    const { backfillEventPlaces } = await import("../../../src/services/eventPlaceBackfill");
    const log = context.app.log.child({}, { level: "silent" });

    // The geocoder is unreachable (the test default), so the place stays unknown.
    await backfillEventPlaces(log);
    expect((await readPlace())?.place).toBeNull();

    stubGeocoder({ quarter: "Rynok Square", city: "Lviv" });
    await backfillEventPlaces(log);
    expect(await readPlace()).toEqual({ place: "Rynok Square", city: "Lviv" });

    const info = vi.spyOn(log, "info");
    await backfillEventPlaces(log);
    expect(info).not.toHaveBeenCalled();
  });

  it("clears places stored as areas once, so they are looked up again as streets", async () => {
    const { userId } = await registerUser(context, "places-migration@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Area era" });
    await context.run("UPDATE events SET place = 'Podil'", []);
    await context.run("PRAGMA user_version = 0", []);
    const { init } = await import("../../../src/db/sqlite");
    const readPlace = async () => (await context.get<{ place: string | null }>("SELECT place FROM events WHERE id = ?", [eventId]))?.place;

    await init();
    expect(await readPlace()).toBeNull();

    await context.run("UPDATE events SET place = 'Olenivska Street, 9'", []);
    await init();
    expect(await readPlace()).toBe("Olenivska Street, 9");
  });
});
