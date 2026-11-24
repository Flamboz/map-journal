import { get } from "../sqlite";
import { failure, type ServiceResult } from "../../services/serviceResult";

export enum EventAccess {
  Owner = "owner",
  Shared = "shared",
}

export async function getEventAccess(eventId: string, userId: number): Promise<EventAccess | null> {
  const row = (await get(
    `SELECT events.user_id AS user_id, event_shares.shared_with_user_id AS shared_with_user_id
     FROM events
     LEFT JOIN event_shares
       ON event_shares.event_id = events.id
      AND event_shares.shared_with_user_id = ?
     WHERE events.id = ?`,
    [userId, eventId],
  )) as { user_id: number; shared_with_user_id: number | null } | null;

  if (!row) {
    return null;
  }

  if (Number(row.user_id) === userId) {
    return EventAccess.Owner;
  }

  return row.shared_with_user_id === null ? null : EventAccess.Shared;
}

// 404 for events the user cannot see, so their existence is not revealed; 403 for read-only shares.
export async function getOwnerOnlyFailure(
  eventId: string,
  userId: number,
  message: string,
): Promise<ServiceResult<never> | null> {
  const access = await getEventAccess(eventId, userId);
  if (access === EventAccess.Owner) {
    return null;
  }

  return access === EventAccess.Shared
    ? failure(403, "FORBIDDEN", message)
    : failure(404, "EVENT_NOT_FOUND", "Event not found.");
}
