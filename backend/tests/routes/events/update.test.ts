import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "crypto";
import { createTestAppContext, TestAppContext } from "../../utils/testApp";
import { createEvent } from "../../utils/factories";

async function registerUser(context: TestAppContext, email: string) {
  const response = await context.app.inject({
    method: "POST",
    url: "/auth/register",
    payload: { email, password: "supersecure" },
  });

  const body = response.json() as { user: { id: number }; accessToken: string };
  return {
    userId: body.user.id,
    authHeaders: { authorization: `Bearer ${body.accessToken}` },
  };
}

describe("update event route", () => {
  let context: TestAppContext;

  beforeEach(async () => {
    context = await createTestAppContext();
  });

  afterEach(async () => {
    await context.cleanup();
  });

  it("updates an owned event", async () => {
    const { userId, authHeaders } = await registerUser(context, "event-update@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Before" });

    const response = await context.app.inject({
      method: "PATCH",
      url: `/events/${eventId}`,
      headers: authHeaders,
      payload: {
        name: "After",
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().event.name).toBe("After");
  });

  it("hides another user's event from updates", async () => {
    const owner = await registerUser(context, "event-owner@example.com");
    const other = await registerUser(context, "event-other@example.com");
    const eventId = await createEvent(context.run, { userId: owner.userId, title: "Private" });

    const response = await context.app.inject({
      method: "PATCH",
      url: `/events/${eventId}`,
      headers: other.authHeaders,
      payload: {
        name: "Hijack",
      },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json().error).toBe("EVENT_NOT_FOUND");
  });

  it("forbids updates by a share recipient", async () => {
    const owner = await registerUser(context, "event-share-owner@example.com");
    const recipient = await registerUser(context, "event-share-recipient@example.com");
    const eventId = await createEvent(context.run, { userId: owner.userId, title: "Shared" });
    await context.run("INSERT INTO event_shares (event_id, shared_with_user_id) VALUES (?, ?)", [eventId, recipient.userId]);

    const response = await context.app.inject({
      method: "PATCH",
      url: `/events/${eventId}`,
      headers: recipient.authHeaders,
      payload: { name: "Hijack" },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error).toBe("FORBIDDEN");
  });

  it("rejects invalid dates and over-long text", async () => {
    const { userId, authHeaders } = await registerUser(context, "event-update-invalid@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Valid" });

    for (const payload of [
      { startDate: "not-a-date" },
      { startDate: "2026-02-30" },
      { name: "x".repeat(201) },
      { description: "x".repeat(5001) },
    ]) {
      const response = await context.app.inject({ method: "PATCH", url: `/events/${eventId}`, headers: authHeaders, payload });
      expect(response.statusCode, JSON.stringify(payload)).toBe(400);
    }
  });

  it("moves an event to new coordinates and stores the new city", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ address: { city: "Kyiv", country: "Ukraine" }, display_name: "Kyiv, Ukraine" })),
    );
    const { userId, authHeaders } = await registerUser(context, "event-update-move@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Moving" });

    const response = await context.app.inject({
      method: "PATCH",
      url: `/events/${eventId}`,
      headers: authHeaders,
      payload: { lat: 50.4501, lng: 30.5234 },
    });

    vi.unstubAllGlobals();
    expect(response.statusCode).toBe(200);
    expect(response.json().event).toMatchObject({ lat: 50.4501, lng: 30.5234, city: "Kyiv", name: "Moving" });
  });

  it("rejects a move with missing or out-of-range coordinates", async () => {
    const { userId, authHeaders } = await registerUser(context, "event-update-move-invalid@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Staying" });

    for (const payload of [
      { lat: 50.45 },
      { lng: 30.52 },
      { lat: 91, lng: 0 },
      { lat: 0, lng: 181 },
      { lat: null, lng: null },
      { lat: "", lng: "" },
    ]) {
      const response = await context.app.inject({ method: "PATCH", url: `/events/${eventId}`, headers: authHeaders, payload });
      expect(response.statusCode, JSON.stringify(payload)).toBe(400);
    }
  });

  it("allows owners to add and remove shared recipients", async () => {
    const owner = await registerUser(context, "owner-update-share@example.com");
    await registerUser(context, "friend-a-update-share@example.com");
    await registerUser(context, "friend-b-update-share@example.com");
    const eventId = await createEvent(context.run, { userId: owner.userId, title: "Before" });

    const shareResponse = await context.app.inject({
      method: "PATCH",
      url: `/events/${eventId}`,
      headers: owner.authHeaders,
      payload: {
        visibility: "share_with",
        sharedWithEmails: ["friend-a-update-share@example.com", "friend-b-update-share@example.com"],
      },
    });

    expect(shareResponse.statusCode).toBe(200);
    expect(shareResponse.json().event.sharedWithEmails).toEqual([
      "friend-a-update-share@example.com",
      "friend-b-update-share@example.com",
    ]);

    const privateResponse = await context.app.inject({
      method: "PATCH",
      url: `/events/${eventId}`,
      headers: owner.authHeaders,
      payload: {
        visibility: "private",
        sharedWithEmails: [],
      },
    });

    expect(privateResponse.statusCode).toBe(200);
    expect(privateResponse.json().event.visibility).toBe("private");
    expect(privateResponse.json().event.sharedWithEmails).toEqual([]);
  });

  it("applies staged photo deletes and preview changes in the same update request", async () => {
    const { userId, authHeaders } = await registerUser(context, "event-update-photos@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Before" });
    const firstPhotoId = randomUUID();
    const secondPhotoId = randomUUID();

    await context.run(
      `INSERT INTO event_photos (id, event_id, file_path, sort_order)
       VALUES (?, ?, ?, ?), (?, ?, ?, ?)`,
      [
        firstPhotoId,
        eventId,
        `user-${userId}/event-${eventId}/a.jpg`,
        1,
        secondPhotoId,
        eventId,
        `user-${userId}/event-${eventId}/b.jpg`,
        2,
      ],
    );

    const response = await context.app.inject({
      method: "PATCH",
      url: `/events/${eventId}`,
      headers: authHeaders,
      payload: {
        name: "After",
        photoIdsToDelete: [firstPhotoId],
        previewPhotoId: secondPhotoId,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().event.photos).toHaveLength(1);
    expect(response.json().event.photos[0].id).toBe(secondPhotoId);

    const storedPhotos = (await context.all(
      "SELECT id, sort_order FROM event_photos WHERE event_id = ? ORDER BY sort_order ASC, id ASC",
      [eventId],
    )) as Array<{ id: string; sort_order: number }>;
    expect(storedPhotos).toEqual([{ id: secondPhotoId, sort_order: 1 }]);
  });
});
