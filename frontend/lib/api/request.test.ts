import { afterEach, describe, expect, it, vi } from "vitest";
import { makeMapEvent } from "../../test/fixtures";
import { ApiClientError, getApiErrorMessage, isApiErrorCode } from "./errors";
import { deleteEventPhoto } from "./photos";
import { fetchEventById, fetchUserEvents, updateEvent } from "./events";

function mockFetchResponse(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok: status >= 200 && status < 300, status, json: async () => body }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API requests", () => {
  it("sends the bearer token and filters, and makes attachment URLs absolute", async () => {
    const event = makeMapEvent({
      photos: [{ id: "p1", path: "a.jpg", url: "/uploads/a.jpg?exp=1&sig=x", displayUrl: "/uploads/a.display.webp?exp=1&sig=x", thumbUrl: "/uploads/a.thumb.webp?exp=1&sig=x", createdAt: "2026-03-01" }],
    });
    mockFetchResponse(200, { events: [event] });

    const events = await fetchUserEvents("token-1", { labels: ["Trip", "Cafe"], search: "" });

    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(String(url)).toContain("/events?labels=Trip&labels=Cafe");
    expect(String(url)).not.toContain("search=");
    expect(init?.headers).toEqual({ Authorization: "Bearer token-1" });
    expect(events[0].photos[0].url).toMatch(/^https?:\/\/.+\/uploads\/a\.jpg\?exp=1&sig=x$/);
  });

  it("maps the backend's EVENT_NOT_FOUND and INVALID_EVENT to EVENT_NOT_FOUND", async () => {
    mockFetchResponse(404, { error: "EVENT_NOT_FOUND", message: "Event not found." });
    await expect(fetchEventById("e1", "token-1")).rejects.toSatisfy((error) => isApiErrorCode(error, "EVENT_NOT_FOUND"));

    mockFetchResponse(400, { error: "INVALID_EVENT", message: "A valid eventId is required." });
    await expect(fetchEventById("not-a-uuid", "token-1")).rejects.toSatisfy((error) =>
      isApiErrorCode(error, "EVENT_NOT_FOUND"),
    );
  });

  it("tells a missing photo apart from a missing event", async () => {
    mockFetchResponse(404, { error: "PHOTO_NOT_FOUND", message: "Photo not found." });

    await expect(deleteEventPhoto("token-1", "e1", "p1")).rejects.toSatisfy((error) =>
      isApiErrorCode(error, "EVENT_PHOTO_NOT_FOUND"),
    );
  });

  it("keeps the backend's message for a rejected request so the user can fix it", async () => {
    mockFetchResponse(400, { error: "SHARED_USER_NOT_FOUND", message: "Every shared email must belong to an existing user." });

    const error = await updateEvent("token-1", {
      eventId: "e1",
      name: "Walk",
      startDate: "2026-03-01",
      visibility: "share_with",
      sharedWithEmails: ["missing@example.com"],
    }).catch((caught: unknown) => caught);

    expect(isApiErrorCode(error, "EVENT_UPDATE_FAILED")).toBe(true);
    expect(getApiErrorMessage(error, "fallback")).toBe("Every shared email must belong to an existing user.");
  });

  it("uses the fallback message for server errors and network failures", async () => {
    mockFetchResponse(500, { error: "SERVER_ERROR", message: "Internal server error" });
    const serverError = await fetchUserEvents("token-1").catch((caught: unknown) => caught);
    expect(getApiErrorMessage(serverError, "fallback")).toBe("fallback");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const networkError = await fetchUserEvents("token-1").catch((caught: unknown) => caught);
    expect(networkError).toBeInstanceOf(ApiClientError);
    expect(getApiErrorMessage(networkError, "fallback")).toBe("fallback");
  });

  it("rejects a response that does not match the expected shape", async () => {
    mockFetchResponse(200, { events: [{ id: "e1", title: "Old shape" }] });

    await expect(fetchUserEvents("token-1")).rejects.toSatisfy((error) => isApiErrorCode(error, "EVENTS_FETCH_FAILED"));
  });
});
