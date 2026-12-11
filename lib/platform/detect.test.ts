import { describe, expect, it } from "vitest";
import { detectPlatform } from "./detect";

describe("detectPlatform", () => {
  it("detects youtu.be links with whitespace and tracking params", () => {
    expect(detectPlatform(" https://youtu.be/abc?si=x ")).toBe("youtube");
  });
  it("detects mobile facebook watch links", () => {
    expect(detectPlatform("https://m.facebook.com/watch?v=1")).toBe("facebook");
  });
  it("detects fb.watch short links", () => {
    expect(detectPlatform("https://fb.watch/abc")).toBe("facebook");
  });
  it("detects instagram reels", () => {
    expect(detectPlatform("https://www.instagram.com/reel/x/")).toBe("instagram");
  });
  it("maps twitter.com to x", () => {
    expect(detectPlatform("https://twitter.com/a/status/1")).toBe("x");
  });
  it("rejects lookalike hosts", () => {
    expect(detectPlatform("https://evil-youtube.com/")).toBeNull();
  });
  it("rejects non-urls", () => {
    expect(detectPlatform("not a url")).toBeNull();
  });
  it("rejects non-http protocols", () => {
    expect(detectPlatform("ftp://youtube.com")).toBeNull();
  });
});
