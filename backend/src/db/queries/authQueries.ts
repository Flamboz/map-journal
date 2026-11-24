import { get, run } from "../sqlite";

export type AuthUserRow = {
  id: number;
  email: string;
  password_hash: string;
};

export type AuthUserLookupRow = {
  id: number;
  email: string;
};

export async function getUserByEmail(email: string): Promise<AuthUserRow | null> {
  return get<AuthUserRow>("SELECT id, email, password_hash FROM users WHERE email = ?", [email]);
}

export async function getUserLookupByEmail(email: string): Promise<AuthUserLookupRow | null> {
  return get<AuthUserLookupRow>("SELECT id, email FROM users WHERE email = ?", [email]);
}

export async function getUserById(userId: number): Promise<AuthUserLookupRow | null> {
  return get<AuthUserLookupRow>("SELECT id, email FROM users WHERE id = ?", [userId]);
}

export async function insertUser(email: string, passwordHash: string): Promise<number | null> {
  const result = await run("INSERT INTO users (email, password_hash) VALUES (?, ?)", [email, passwordHash]);
  return result.lastID;
}
