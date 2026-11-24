import { createHmac, timingSafeEqual } from "crypto";

const UPLOAD_URL_TTL_SECONDS = 60 * 60;

function getUploadSigningSecret(): string {
  const secret = process.env.AUTH_TOKEN_SECRET;
  if (!secret) {
    throw new Error("AUTH_TOKEN_SECRET must be set.");
  }

  return secret;
}

function signUploadPath(relativePath: string, expiresAt: number): string {
  return createHmac("sha256", getUploadSigningSecret()).update(`${relativePath}\n${expiresAt}`).digest("base64url");
}

// Expiry is rounded to the hour so the URL stays stable across reloads and the browser can cache the media.
export function buildSignedUploadUrl(relativePath: string): string {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const expiresAt = Math.ceil(nowSeconds / UPLOAD_URL_TTL_SECONDS) * UPLOAD_URL_TTL_SECONDS + UPLOAD_URL_TTL_SECONDS;
  const signature = signUploadPath(relativePath, expiresAt);

  return `/uploads/${relativePath}?exp=${expiresAt}&sig=${signature}`;
}

export function isValidUploadSignature(relativePath: string, rawExpiresAt: unknown, rawSignature: unknown): boolean {
  if (typeof rawExpiresAt !== "string" || typeof rawSignature !== "string") {
    return false;
  }

  const expiresAt = Number(rawExpiresAt);
  if (!Number.isInteger(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expected = Buffer.from(signUploadPath(relativePath, expiresAt), "utf8");
  const provided = Buffer.from(rawSignature, "utf8");

  return expected.length === provided.length && timingSafeEqual(expected, provided);
}
