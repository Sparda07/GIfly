import { describe, expect, it } from "vitest";
import { createRateLimiter, createSlots } from "./limits";

describe("rate limiter", () => {
  it("allows 20 requests per minute per ip, then blocks", () => {
    const allow = createRateLimiter(20, 60_000);
    for (let i = 0; i < 20; i++) expect(allow("1.1.1.1", 1000)).toBe(true);
    expect(allow("1.1.1.1", 1000)).toBe(false);
    expect(allow("2.2.2.2", 1000)).toBe(true);
  });
  it("allows again once the window has passed", () => {
    const allow = createRateLimiter(1, 60_000);
    expect(allow("ip", 0)).toBe(true);
    expect(allow("ip", 59_999)).toBe(false);
    expect(allow("ip", 60_001)).toBe(true);
  });
});

describe("download slots", () => {
  it("hands out at most 3 slots and frees them on release", () => {
    const slots = createSlots(3);
    expect([slots.acquire(), slots.acquire(), slots.acquire()]).toEqual([true, true, true]);
    expect(slots.acquire()).toBe(false);
    slots.release();
    expect(slots.acquire()).toBe(true);
  });
});
