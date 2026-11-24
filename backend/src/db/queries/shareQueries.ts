import { all, run } from "../sqlite";

export async function selectUsersByEmails(emails: string[]): Promise<Array<{ id: number; email: string }>> {
  if (emails.length === 0) {
    return [];
  }

  return all<{ id: number; email: string }>(
    `SELECT id, email FROM users WHERE email IN (${emails.map(() => "?").join(",")})`,
    emails,
  );
}

export async function replaceEventShares(eventId: string, recipientUserIds: number[]): Promise<void> {
  await run("DELETE FROM event_shares WHERE event_id = ?", [eventId]);

  for (const recipientUserId of recipientUserIds) {
    await run("INSERT INTO event_shares (event_id, shared_with_user_id) VALUES (?, ?)", [eventId, recipientUserId]);
  }
}

export async function selectSharedEmails(eventIds: string[]): Promise<Array<{ event_id: string; email: string }>> {
  if (eventIds.length === 0) {
    return [];
  }

  return all<{ event_id: string; email: string }>(
    `SELECT event_shares.event_id, users.email
     FROM event_shares
     INNER JOIN users ON users.id = event_shares.shared_with_user_id
     WHERE event_shares.event_id IN (${eventIds.map(() => "?").join(",")})
     ORDER BY users.email ASC`,
    eventIds,
  );
}
