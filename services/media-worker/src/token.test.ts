import { describe, expect, it } from "vitest";
import { signToken, verifyToken } from "./token";

const SECRET = "test-secret-0123456789";
const URL_A = "https://youtu.be/abc";
const NOW = 1_700_000_000_000;

describe("download tokens", () => {
  it("verifies a token it signed", () => {
    expect(verifyToken(URL_A, signToken(URL_A, SECRET, NOW), SECRET, NOW + 1000)).toBe(true);
  });
  it("rejects a token signed for a different url", () => {
    expect(verifyToken("https://youtu.be/zzz", signToken(URL_A, SECRET, NOW), SECRET, NOW)).toBe(false);
  });
  it("rejects an expired token", () => {
    expect(verifyToken(URL_A, signToken(URL_A, SECRET, NOW), SECRET, NOW + 600_001)).toBe(false);
  });
  it("rejects a tampered signature", () => {
    const token = signToken(URL_A, SECRET, NOW);
    const last = token.at(-1) === "0" ? "1" : "0";
    expect(verifyToken(URL_A, token.slice(0, -1) + last, SECRET, NOW)).toBe(false);
  });
  it("rejects malformed tokens", () => {
    expect(verifyToken(URL_A, "abc", SECRET, NOW)).toBe(false);
  });
});
