import { describe, expect, it } from "vitest";
import type { JWT } from "next-auth/jwt";
import { authOptions } from "./auth.config";
import { ACCESS_TOKEN_EXPIRED_ERROR } from "./lib/authSession";

function buildBackendToken(expiresAtSeconds: number): string {
  const payload = Buffer.from(JSON.stringify({ sub: 1, email: "a@b.test", iat: 0, exp: expiresAtSeconds })).toString("base64url");
  return `${payload}.signature`;
}

async function runJwtCallback(token: JWT, user?: { id: string; email: string; accessToken: string }) {
  const jwt = authOptions.callbacks?.jwt;
  if (!jwt) {
    throw new Error("jwt callback missing");
  }

  return jwt({ token, user, account: null } as Parameters<typeof jwt>[0]);
}

describe("auth jwt callback", () => {
  it("keeps a backend token that has not expired", async () => {
    const accessToken = buildBackendToken(Math.floor(Date.now() / 1000) + 3600);
    const token = await runJwtCallback({}, { id: "1", email: "a@b.test", accessToken });

    expect(token.accessToken).toBe(accessToken);
    expect(token.error).toBeUndefined();
  });

  it("drops an expired backend token and flags the session", async () => {
    const accessToken = buildBackendToken(Math.floor(Date.now() / 1000) - 1);
    const token = await runJwtCallback({}, { id: "1", email: "a@b.test", accessToken });

    expect(token.accessToken).toBeUndefined();
    expect(token.error).toBe(ACCESS_TOKEN_EXPIRED_ERROR);
  });
});
