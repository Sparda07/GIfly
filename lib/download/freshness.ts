/** Tokens look like "<expiresAtMs>.<signature>". Refresh a minute early so a click never hits an expired link. */
export function isTicketFresh(token: string, now = Date.now()): boolean {
  const expiresAt = Number(token.split(".")[0]);
  return Number.isFinite(expiresAt) && expiresAt - now > 60_000;
}
