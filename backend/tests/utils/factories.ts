import { randomUUID } from "crypto";
import type { TestAppContext } from "./testApp";

type RunFn = (typeof import("../../src/db/sqlite"))["run"];

/** Registers a user through the API and returns their id and auth headers. */
export async function registerUser(context: Pick<TestAppContext, "app">, email: string) {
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

/** Builds a multipart photo upload body the way a browser would send it. */
export async function buildMultipart(files: File[]) {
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

export async function createEvent(run: RunFn, data: { userId: number; title: string; lat?: number; lng?: number }) {
  const eventId = randomUUID();
  await run(
    `INSERT INTO events (id, user_id, title, start_date, end_date, description, rating, labels, visit_company, lat, lng)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      eventId,
      data.userId,
      data.title,
      "2026-03-10",
      null,
      "",
      null,
      "[]",
      "",
      data.lat ?? 40.7128,
      data.lng ?? -74.006,
    ],
  );
  return eventId;
}
