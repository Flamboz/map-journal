import { hashPassword, verifyPassword } from "../auth/hash";
import { getUserByEmail, getUserLookupByEmail, insertUser } from "../db/queries/authQueries";
import type { AuthenticatedUser } from "../auth/token";

export async function registerUser(email: string, password: string): Promise<AuthenticatedUser | null> {
  if (await getUserLookupByEmail(email)) {
    return null;
  }

  const userId = await insertUser(email, await hashPassword(password));
  return userId === null ? null : { id: userId, email };
}

export async function authenticateUser(email: string, password: string): Promise<AuthenticatedUser | null> {
  const user = await getUserByEmail(email);
  if (!user || !(await verifyPassword(user.password_hash, password))) {
    return null;
  }

  return { id: user.id, email: user.email };
}
