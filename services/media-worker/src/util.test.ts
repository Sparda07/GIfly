import { describe, expect, it } from "vitest";
import { friendlyError, isAllowedUrl, pickQualities, safeFilename } from "./util";

describe("pickQualities", () => {
  it("offers every rung up to the best video height, ignoring audio-only and null heights", () => {
    expect(
      pickQualities([
        { height: 2160 },
        { height: 720 },
        { height: 480 },
        { height: 144 },
        { height: null },
        { height: 720, vcodec: "none" },
      ])
    ).toEqual([1080, 720, 480, 360]);
  });
  it("stops at the max height", () => {
    expect(pickQualities([{ height: 720 }])).toEqual([720, 480, 360]);
  });
  it("always offers 360 for tiny videos", () => {
    expect(pickQualities([{ height: 240 }])).toEqual([360]);
  });
  it("returns nothing when there are no formats", () => {
    expect(pickQualities([])).toEqual([]);
  });
});

describe("safeFilename", () => {
  it("replaces characters that are illegal in filenames", () => {
    expect(safeFilename('a/b:c*?"<>|')).toBe("a b c.mp4");
  });
  it("falls back when the title is empty", () => {
    expect(safeFilename("")).toBe("gifly-video.mp4");
    expect(safeFilename(undefined)).toBe("gifly-video.mp4");
  });
  it("truncates long titles", () => {
    const name = safeFilename("x".repeat(200));
    expect(name.length).toBeLessThanOrEqual(84);
    expect(name.endsWith(".mp4")).toBe(true);
  });
});

describe("isAllowedUrl", () => {
  it("accepts supported platforms", () => {
    expect(isAllowedUrl("https://www.youtube.com/watch?v=1")).toBe(true);
    expect(isAllowedUrl("https://fb.watch/x")).toBe(true);
  });
  it("rejects internal and unknown hosts", () => {
    expect(isAllowedUrl("http://localhost:8787")).toBe(false);
    expect(isAllowedUrl("http://169.254.169.254/latest")).toBe(false);
  });
});

describe("friendlyError", () => {
  it("explains YouTube bot blocks", () => {
    expect(friendlyError("ERROR: Sign in to confirm you're not a bot")).toContain("YouTube");
  });
  it("explains private videos", () => {
    expect(friendlyError("ERROR: Private video")).toContain("private");
  });
});
