import { describe, expect, it } from "vitest";
import { isTicketFresh } from "./freshness";

describe("isTicketFresh", () => {
  it("is fresh well before expiry", () => {
    expect(isTicketFresh("1000000.abc", 1000000 - 120_000)).toBe(true);
  });
  it("is stale within a minute of expiry, so the link is refreshed before it fails", () => {
    expect(isTicketFresh("1000000.abc", 1000000 - 30_000)).toBe(false);
  });
  it("treats malformed tokens as stale", () => {
    expect(isTicketFresh("garbage", 0)).toBe(false);
  });
});
