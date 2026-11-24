import { getUserById, getUserLookupByEmail } from "../db/queries/authQueries";
import { selectSharedEmails, selectUsersByEmails } from "../db/queries/shareQueries";
import { EventVisibility, normalizeEventVisibility } from "./eventModel";
import { failure, ServiceResult, success } from "./serviceResult";
import { isValidEmail, normalizeEmail } from "../utils/validators";

type ResolvedShareRecipients = {
  visibility: EventVisibility;
  recipientUserIds: number[];
};

export async function resolveShareRecipients(input: {
  ownerUserId: number;
  visibility?: unknown;
  sharedWithEmails?: unknown;
}): Promise<ServiceResult<ResolvedShareRecipients>> {
  const visibility = normalizeEventVisibility(input.visibility);
  if (visibility === EventVisibility.Private) {
    return success({ visibility, recipientUserIds: [] });
  }

  const owner = await getUserById(input.ownerUserId);
  if (!owner) {
    return failure(400, "INVALID_USER", "A valid userId is required.");
  }

  const normalizedEmails = Array.isArray(input.sharedWithEmails)
    ? input.sharedWithEmails.map((entry) => normalizeEmail(entry)).filter(Boolean)
    : [];
  if (normalizedEmails.length === 0) {
    return failure(400, "MISSING_SHARED_RECIPIENTS", "Add at least one existing email to share this event.");
  }

  if (normalizedEmails.some((email) => !isValidEmail(email))) {
    return failure(400, "INVALID_SHARED_EMAIL", "One or more shared email addresses are invalid.");
  }

  const uniqueEmails = Array.from(new Set(normalizedEmails));
  if (uniqueEmails.length !== normalizedEmails.length) {
    return failure(400, "DUPLICATE_SHARED_EMAIL", "Each shared email can only be added once.");
  }

  if (uniqueEmails.includes(owner.email)) {
    return failure(400, "SELF_SHARE_NOT_ALLOWED", "You cannot share an event with your own email.");
  }

  const resolvedUsers = await selectUsersByEmails(uniqueEmails);
  if (resolvedUsers.length !== uniqueEmails.length) {
    return failure(400, "SHARED_USER_NOT_FOUND", "Every shared email must belong to an existing user.");
  }

  const userIdByEmail = new Map(resolvedUsers.map((user) => [user.email, user.id]));
  return success({
    visibility,
    recipientUserIds: uniqueEmails.flatMap((email) => userIdByEmail.get(email) ?? []),
  });
}

export async function getSharedEmailsByEventIds(eventIds: string[]): Promise<Map<string, string[]>> {
  const sharedEmailsByEvent = new Map<string, string[]>();

  for (const row of await selectSharedEmails(eventIds)) {
    const emails = sharedEmailsByEvent.get(row.event_id) ?? [];
    emails.push(row.email);
    sharedEmailsByEvent.set(row.event_id, emails);
  }

  return sharedEmailsByEvent;
}

export async function findShareableUserByEmail(email: unknown): Promise<{ exists: boolean; email: string | null }> {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
    return { exists: false, email: null };
  }

  const user = await getUserLookupByEmail(normalizedEmail);
  return {
    exists: Boolean(user),
    email: user?.email ?? null,
  };
}
