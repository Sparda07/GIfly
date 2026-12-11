import { createHmac, timingSafeEqual } from "node:crypto";

export const TOKEN_TTL_MS = 10 * 60 * 1000;

function sign(url: string, expiresAt: number, secret: string) {
  return createHmac("sha256", secret).update(`${url}|${expiresAt}`).digest("hex");
}

/** Token format: "<expiresAtMs>.<hex hmac>" bound to one exact URL. */
export function signToken(url: string, secret: string, now = Date.now()): string {
  const expiresAt = now + TOKEN_TTL_MS;
  return `${expiresAt}.${sign(url, expiresAt, secret)}`;
}

export function verifyToken(
  url: string,
  token: string,
  secret: string,
  now = Date.now()
): boolean {
  const match = /^(\d+)\.([0-9a-f]{64})$/.exec(token);
  if (!match) return false;

  const expiresAt = Number(match[1]);
  if (!Number.isSafeInteger(expiresAt) || expiresAt < now) return false;

  const expected = Buffer.from(sign(url, expiresAt, secret), "hex");
  const given = Buffer.from(match[2], "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}
