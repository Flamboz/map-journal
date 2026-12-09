import { all, get, run } from "../sqlite";
import type { EventRow } from "../../services/eventModel";

const ACCESSIBLE_EVENT_SELECT = `
  SELECT DISTINCT
    events.id,
    events.user_id,
    events.title,
    events.start_date,
    events.end_date,
    events.description,
    events.rating,
    events.labels,
    events.visit_company,
    events.city,
    events.place,
    events.lat,
    events.lng,
    events.created_at,
    owners.email AS owner_email,
    CASE WHEN events.user_id = ? THEN 'owner' ELSE 'shared' END AS access_level
  FROM events
  INNER JOIN users AS owners ON owners.id = events.user_id
  LEFT JOIN event_shares AS requester_shares
    ON requester_shares.event_id = events.id
   AND requester_shares.shared_with_user_id = ?
  WHERE (events.user_id = ? OR requester_shares.shared_with_user_id IS NOT NULL)`;

const NEWEST_FIRST = "ORDER BY events.created_at DESC, events.id DESC";

export type EventFilters = {
  search?: string;
  labels: string[];
  visitCompany?: string;
  cities: string[];
  dateFrom?: string;
  dateTo?: string;
};

export type EventFields = {
  name: string;
  startDate: string;
  endDate: string | null;
  description: string;
  rating: number | null;
  labels: string[];
  visitCompany: string;
};

export async function selectAccessibleEvents(userId: number, filters: EventFilters): Promise<EventRow[]> {
  const whereClauses: string[] = [];
  const params: Array<number | string> = [];

  if (filters.search) {
    const search = filters.search.toLowerCase();
    whereClauses.push(
      `(${["events.title", "events.description", "events.city", "events.place"]
        .map((column) => `instr(unicode_lower(COALESCE(${column}, '')), ?) > 0`)
        .join(" OR ")})`,
    );
    params.push(search, search, search, search);
  }

  if (filters.labels.length > 0) {
    whereClauses.push(`(${filters.labels.map(() => "events.labels LIKE ?").join(" OR ")})`);
    params.push(...filters.labels.map((label) => `%"${label}"%`));
  }

  if (filters.cities.length > 0) {
    whereClauses.push(`events.city IN (${filters.cities.map(() => "?").join(", ")})`);
    params.push(...filters.cities);
  }

  if (filters.visitCompany) {
    whereClauses.push("events.visit_company = ?");
    params.push(filters.visitCompany);
  }

  if (filters.dateFrom || filters.dateTo) {
    whereClauses.push("events.start_date IS NOT NULL");

    if (filters.dateTo) {
      whereClauses.push("events.start_date <= ?");
      params.push(filters.dateTo);
    }

    if (filters.dateFrom) {
      whereClauses.push("COALESCE(events.end_date, events.start_date) >= ?");
      params.push(filters.dateFrom);
    }
  }

  const extraWhere = whereClauses.map((clause) => ` AND ${clause}`).join("");
  return all<EventRow>(`${ACCESSIBLE_EVENT_SELECT}${extraWhere} ${NEWEST_FIRST}`, [userId, userId, userId, ...params]);
}

export async function selectAccessibleEventById(eventId: string, userId: number): Promise<EventRow | null> {
  return get<EventRow>(`${ACCESSIBLE_EVENT_SELECT} AND events.id = ?`, [userId, userId, userId, eventId]);
}

export async function selectAccessibleEventPositionsInBox(
  userId: number,
  box: { minLat: number; maxLat: number; minLng: number; maxLng: number },
): Promise<Array<{ id: string; lat: number; lng: number }>> {
  return all<{ id: string; lat: number; lng: number }>(
    `SELECT DISTINCT events.id, events.lat, events.lng
     FROM events
     LEFT JOIN event_shares AS requester_shares
       ON requester_shares.event_id = events.id
      AND requester_shares.shared_with_user_id = ?
     WHERE (events.user_id = ? OR requester_shares.shared_with_user_id IS NOT NULL)
       AND events.lat BETWEEN ? AND ?
       AND events.lng BETWEEN ? AND ?
     ${NEWEST_FIRST}`,
    [userId, userId, box.minLat, box.maxLat, box.minLng, box.maxLng],
  );
}

export async function insertEvent(input: {
  eventId: string;
  userId: number;
  fields: EventFields;
  city: string;
  place: string | null;
  lat: number;
  lng: number;
}): Promise<void> {
  await run(
    `INSERT INTO events (id, user_id, title, start_date, end_date, description, rating, labels, visit_company, city, place, lat, lng)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.eventId,
      input.userId,
      input.fields.name,
      input.fields.startDate,
      input.fields.endDate,
      input.fields.description,
      input.fields.rating,
      JSON.stringify(input.fields.labels),
      input.fields.visitCompany,
      input.city,
      input.place,
      input.lat,
      input.lng,
    ],
  );
}

export async function updateEventFields(eventId: string, fields: EventFields): Promise<void> {
  await run(
    `UPDATE events
     SET title = ?, start_date = ?, end_date = ?, description = ?, rating = ?, labels = ?, visit_company = ?
     WHERE id = ?`,
    [
      fields.name,
      fields.startDate,
      fields.endDate,
      fields.description,
      fields.rating,
      JSON.stringify(fields.labels),
      fields.visitCompany,
      eventId,
    ],
  );
}

export async function updateEventLocation(
  eventId: string,
  location: { lat: number; lng: number; city: string; place: string | null },
): Promise<void> {
  await run("UPDATE events SET lat = ?, lng = ?, city = ?, place = ? WHERE id = ?", [
    location.lat,
    location.lng,
    location.city,
    location.place,
    eventId,
  ]);
}

export async function selectEventsMissingPlace(): Promise<Array<{ id: string; lat: number; lng: number; city: string | null }>> {
  return all<{ id: string; lat: number; lng: number; city: string | null }>(
    "SELECT id, lat, lng, city FROM events WHERE place IS NULL ORDER BY created_at ASC, id ASC",
  );
}

/** Stores a looked-up place, unless the event has since moved; fills the city only if it was empty. */
export async function updateEventPlaceIfUnmoved(
  event: { id: string; lat: number; lng: number },
  names: { city: string; place: string },
): Promise<void> {
  await run(
    `UPDATE events
     SET place = ?, city = CASE WHEN city IS NULL OR city = '' THEN ? ELSE city END
     WHERE id = ? AND lat = ? AND lng = ?`,
    [names.place, names.city, event.id, event.lat, event.lng],
  );
}

export async function deleteEventRows(eventId: string): Promise<void> {
  await run("DELETE FROM event_shares WHERE event_id = ?", [eventId]);
  await run("DELETE FROM event_photos WHERE event_id = ?", [eventId]);
  await run("DELETE FROM events WHERE id = ?", [eventId]);
}

export async function selectLatestOwnedEventPosition(userId: number): Promise<{ lat: number; lng: number } | null> {
  return get<{ lat: number; lng: number }>(
    `SELECT lat, lng FROM events WHERE user_id = ? ${NEWEST_FIRST} LIMIT 1`,
    [userId],
  );
}
