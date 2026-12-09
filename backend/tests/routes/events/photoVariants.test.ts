import fs from "fs";
import path from "path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestAppContext, TestAppContext } from "../../utils/testApp";
import { createEvent } from "../../utils/factories";

type UploadedPhoto = { id: string; path: string; url: string; displayUrl: string; thumbUrl: string };

async function registerUser(context: TestAppContext, email: string) {
  const response = await context.app.inject({
    method: "POST",
    url: "/auth/register",
    payload: { email, password: "supersecure" },
  });

  const body = response.json() as { user: { id: number }; accessToken: string };
  return { userId: body.user.id, authHeaders: { authorization: `Bearer ${body.accessToken}` } };
}

/** A landscape JPEG stored sideways with a "rotate 90°" orientation tag and GPS metadata, as phones save them. */
async function makeSidewaysPhoneJpeg(): Promise<Buffer> {
  return sharp({ create: { width: 3000, height: 1500, channels: 3, background: { r: 200, g: 80, b: 40 } } })
    .jpeg({ quality: 90 })
    .withMetadata({ orientation: 6 })
    .withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "50/1 27/1 0/1" } })
    .toBuffer();
}

function uploadPathFromUrl(url: string): string {
  return decodeURIComponent(new URL(url, "http://localhost").pathname.replace(/^\/uploads\//, ""));
}

describe("resized photo copies", () => {
  let context: TestAppContext;

  beforeEach(async () => {
    context = await createTestAppContext();
  });

  afterEach(async () => {
    await context.cleanup();
  });

  async function upload(eventId: string, authHeaders: Record<string, string>, files: File[]) {
    const formData = new FormData();
    for (const file of files) formData.append("photos", file);
    const request = new Request("http://localhost/upload", { method: "POST", body: formData });

    const response = await context.app.inject({
      method: "POST",
      url: `/events/${eventId}/photos`,
      headers: { ...authHeaders, "content-type": request.headers.get("content-type") ?? "multipart/form-data" },
      payload: Buffer.from(await request.arrayBuffer()),
    });
    expect(response.statusCode).toBe(201);
    return (response.json() as { photos: UploadedPhoto[] }).photos;
  }

  it("makes upright, metadata-free display and thumbnail copies of an uploaded photo", async () => {
    const { userId, authHeaders } = await registerUser(context, "resize@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Trip" });

    const [photo] = await upload(eventId, authHeaders, [
      new File([new Uint8Array(await makeSidewaysPhoneJpeg())], "IMG_0001.jpg", { type: "image/jpeg" }),
    ]);

    expect(uploadPathFromUrl(photo.displayUrl)).toMatch(/\.display\.webp$/);
    expect(uploadPathFromUrl(photo.thumbUrl)).toMatch(/\.thumb\.webp$/);

    const display = await sharp(path.join(context.uploadsDir, uploadPathFromUrl(photo.displayUrl))).metadata();
    const thumb = await sharp(path.join(context.uploadsDir, uploadPathFromUrl(photo.thumbUrl))).metadata();

    // Stored 3000×1500 sideways, so upright it is 1500×3000, scaled to fit 2048 and 720.
    expect([display.format, display.width, display.height]).toEqual(["webp", 1024, 2048]);
    expect([thumb.format, thumb.width, thumb.height]).toEqual(["webp", 360, 720]);
    expect(display.exif).toBeUndefined();
    expect(display.orientation).toBeUndefined();

    const served = await context.app.inject({ method: "GET", url: photo.displayUrl });
    expect(served.statusCode).toBe(200);
    expect(served.headers["content-type"]).toBe("image/webp");
  });

  it("serves videos and undecodable images from the original", async () => {
    const { userId, authHeaders } = await registerUser(context, "resize-fallback@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Mixed" });

    const photos = await upload(eventId, authHeaders, [
      new File([Buffer.from("not really a video")], "clip.mp4", { type: "video/mp4" }),
      new File([Buffer.from("not really a jpeg")], "broken.jpg", { type: "image/jpeg" }),
    ]);

    for (const photo of photos) {
      expect(photo.displayUrl).toBe(photo.url);
      expect(photo.thumbUrl).toBe(photo.url);
    }
    expect(fs.readdirSync(path.dirname(path.join(context.uploadsDir, photos[0].path)))).toHaveLength(2);
  });

  it("removes the copies with the photo", async () => {
    const { userId, authHeaders } = await registerUser(context, "resize-delete@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Delete" });
    const [photo] = await upload(eventId, authHeaders, [
      new File([new Uint8Array(await makeSidewaysPhoneJpeg())], "IMG_0002.jpg", { type: "image/jpeg" }),
    ]);
    const displayFile = path.join(context.uploadsDir, uploadPathFromUrl(photo.displayUrl));
    expect(fs.existsSync(displayFile)).toBe(true);

    const response = await context.app.inject({
      method: "DELETE",
      url: `/events/${eventId}/photos/${photo.id}`,
      headers: authHeaders,
    });

    expect(response.statusCode).toBe(200);
    expect(fs.existsSync(displayFile)).toBe(false);
    expect(fs.existsSync(path.join(context.uploadsDir, uploadPathFromUrl(photo.thumbUrl)))).toBe(false);
  });

  it("makes copies for photos uploaded before copies existed, once", async () => {
    const { userId } = await registerUser(context, "resize-backfill@example.com");
    const eventId = await createEvent(context.run, { userId, title: "Old photos" });
    const relativePath = `user-${userId}/event-${eventId}/old.jpg`;
    fs.mkdirSync(path.dirname(path.join(context.uploadsDir, relativePath)), { recursive: true });
    fs.writeFileSync(path.join(context.uploadsDir, relativePath), await makeSidewaysPhoneJpeg());
    await context.run("INSERT INTO event_photos (id, event_id, file_path, sort_order) VALUES (?, ?, ?, 1)", [
      "11111111-1111-4111-8111-111111111111",
      eventId,
      relativePath,
    ]);

    const { backfillPhotoVariants } = await import("../../../src/services/photoVariantBackfill");
    const log = context.app.log.child({}, { level: "silent" });
    await backfillPhotoVariants(log);
    const info = vi.spyOn(log, "info");
    await backfillPhotoVariants(log);

    const row = await context.get<{ display_path: string | null; thumb_path: string | null }>(
      "SELECT display_path, thumb_path FROM event_photos WHERE file_path = ?",
      [relativePath],
    );
    expect(row?.display_path).toBe(`user-${userId}/event-${eventId}/old.display.webp`);
    expect(fs.existsSync(path.join(context.uploadsDir, row?.thumb_path ?? ""))).toBe(true);
    // The second run had nothing left to do.
    expect(info).not.toHaveBeenCalled();
  });
});
