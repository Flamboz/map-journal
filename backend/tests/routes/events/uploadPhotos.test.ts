import fs from "fs";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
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

async function buildMultipart(files: File[]) {
  const formData = new FormData();
  for (const file of files) {
    formData.append("photos", file);
  }

  const request = new Request("http://localhost/upload", { method: "POST", body: formData });
  return {
    contentType: request.headers.get("content-type") ?? "multipart/form-data",
    payload: Buffer.from(await request.arrayBuffer()),
  };
}

describe("upload photos route", () => {
  let context: TestAppContext;

  beforeEach(async () => {
    context = await createTestAppContext();
  });

  afterEach(async () => {
    await context.cleanup();
  });

  async function uploadFiles(eventId: string, authHeaders: Record<string, string>, files: File[]) {
    const multipart = await buildMultipart(files);
    return context.app.inject({
      method: "POST",
      url: `/events/${eventId}/photos`,
      headers: { ...authHeaders, "content-type": multipart.contentType },
      payload: multipart.payload,
    });
  }

  it("rejects non-multipart payload", async () => {
    const { userId, authHeaders } = await registerUser(context, "photo-upload@example.com");
    const eventId = await createEvent(context.run, { userId, title: "With photos" });

    const response = await context.app.inject({
      method: "POST",
      url: `/events/${eventId}/photos`,
      headers: authHeaders,
      payload: { anything: true },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe("INVALID_MULTIPART");
  });

  it("rejects invalid event id", async () => {
    const { authHeaders } = await registerUser(context, "photo-upload-invalid@example.com");
    const response = await context.app.inject({
      method: "POST",
      url: "/events/not-a-uuid/photos",
      headers: authHeaders,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe("INVALID_EVENT");
  });

  it("rejects HTML disguised as an image and keeps nothing from the request", async () => {
    const { userId, authHeaders } = await registerUser(context, "photo-upload-html@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Disguised" });

    const response = await uploadFiles(eventId, authHeaders, [
      new File(["png-bytes"], "ok.png", { type: "image/png" }),
      new File(["<script>alert(1)</script>"], "evil.html", { type: "image/png" }),
    ]);

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe("INVALID_FILE_TYPE");
    expect(await context.all("SELECT id FROM event_photos WHERE event_id = ?", [eventId])).toHaveLength(0);
    expect(fs.existsSync(path.join(context.uploadsDir, `user-${userId}`, `event-${eventId}`))).toBe(false);
  });

  it("stores uploads under generated names behind signed, expiring URLs", async () => {
    const { userId, authHeaders } = await registerUser(context, "photo-upload-signed@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Signed" });

    const response = await uploadFiles(eventId, authHeaders, [
      new File(["png-bytes"], "../../My Photo.PNG", { type: "image/png" }),
    ]);

    expect(response.statusCode).toBe(201);
    const [photo] = response.json().photos as Array<{ path: string; url: string }>;
    expect(photo.path).toMatch(new RegExp(`^user-${userId}/event-${eventId}/[0-9a-f-]{36}\\.png$`));
    expect(photo.url).toMatch(/\?exp=\d+&sig=/);

    const signed = await context.app.inject({ method: "GET", url: photo.url });
    expect(signed.statusCode).toBe(200);
    expect(signed.headers["x-content-type-options"]).toBe("nosniff");
    expect(signed.body).toBe("png-bytes");

    const unsigned = await context.app.inject({ method: "GET", url: `/uploads/${photo.path}` });
    expect(unsigned.statusCode).toBe(404);

    const tampered = await context.app.inject({ method: "GET", url: photo.url.replace(/exp=\d+/, "exp=9999999999") });
    expect(tampered.statusCode).toBe(404);
  });

  it("rejects files over the size limit with 413 and keeps nothing", async () => {
    const { userId, authHeaders } = await registerUser(context, "photo-upload-large@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Large" });

    const response = await uploadFiles(eventId, authHeaders, [
      new File([new Uint8Array(25 * 1024 * 1024 + 1)], "large.png", { type: "image/png" }),
    ]);

    expect(response.statusCode).toBe(413);
    expect(await context.all("SELECT id FROM event_photos WHERE event_id = ?", [eventId])).toHaveLength(0);
  });

  it("hides another user's event from uploads", async () => {
    const owner = await registerUser(context, "photo-upload-owner@example.com");
    const other = await registerUser(context, "photo-upload-other@example.com");
    const eventId = await createEvent(context.run, { userId: owner.userId, title: "Owner only" });

    const response = await uploadFiles(eventId, other.authHeaders, [
      new File(["png-bytes"], "a.png", { type: "image/png" }),
    ]);

    expect(response.statusCode).toBe(404);
  });
});
