import { describe, expect, it } from "vitest";
import { applyAspect, clampCrop, dragCrop } from "./crop";

describe("clampCrop", () => {
  it("clamps inside the video and rounds down to even numbers", () => {
    expect(clampCrop({ x: -10, y: 5, w: 2000, h: 101 }, 1280, 720)).toEqual({ x: 0, y: 4, w: 1280, h: 100 });
  });
  it("enforces a 16px minimum and keeps the box inside", () => {
    const c = clampCrop({ x: 1270, y: 0, w: 4, h: 4 }, 1280, 720);
    expect(c.w).toBeGreaterThanOrEqual(16);
    expect(c.h).toBeGreaterThanOrEqual(16);
    expect(c.x + c.w).toBeLessThanOrEqual(1280);
  });
  it("handles odd video sizes", () => {
    const c = clampCrop({ x: 0, y: 0, w: 641, h: 361 }, 641, 361);
    expect(c).toEqual({ x: 0, y: 0, w: 640, h: 360 });
  });
});

describe("applyAspect", () => {
  it("fits the largest centered square inside the current box", () => {
    expect(applyAspect({ x: 0, y: 0, w: 1280, h: 720 }, 1, 1280, 720)).toEqual({ x: 280, y: 0, w: 720, h: 720 });
  });
  it("fits a portrait 9:16 box", () => {
    const c = applyAspect({ x: 0, y: 0, w: 1280, h: 720 }, 9 / 16, 1280, 720);
    expect(c.h).toBe(720);
    expect(Math.abs(c.w / c.h - 9 / 16)).toBeLessThan(0.01);
    expect(c.x + c.w / 2).toBeCloseTo(640, -1);
  });
  it("returns the box unchanged for free aspect", () => {
    expect(applyAspect({ x: 10, y: 10, w: 300, h: 200 }, null, 1280, 720)).toEqual({ x: 10, y: 10, w: 300, h: 200 });
  });
});


describe("dragCrop", () => {
  const V = [1280, 720] as const;
  it("moves the box", () => {
    expect(dragCrop({ x: 0, y: 0, w: 100, h: 100 }, "move", 20, 10, null, ...V)).toEqual({ x: 20, y: 10, w: 100, h: 100 });
  });
  it("stops moving at the video edge", () => {
    expect(dragCrop({ x: 0, y: 0, w: 100, h: 100 }, "move", -50, -50, null, ...V)).toEqual({ x: 0, y: 0, w: 100, h: 100 });
  });
  it("resizes freely from the bottom-right corner", () => {
    expect(dragCrop({ x: 0, y: 0, w: 100, h: 100 }, "se", 50, 20, null, ...V)).toEqual({ x: 0, y: 0, w: 150, h: 120 });
  });
  it("keeps the opposite corner anchored when resizing from the top-left", () => {
    expect(dragCrop({ x: 100, y: 100, w: 200, h: 200 }, "nw", 20, 20, null, ...V)).toEqual({ x: 120, y: 120, w: 180, h: 180 });
  });
  it("keeps the aspect ratio when one is chosen", () => {
    expect(dragCrop({ x: 0, y: 0, w: 100, h: 100 }, "se", 60, 0, 1, ...V)).toEqual({ x: 0, y: 0, w: 160, h: 160 });
  });
  it("doesn't grow past the edge with a locked aspect", () => {
    expect(dragCrop({ x: 1180, y: 0, w: 100, h: 100 }, "se", 500, 500, 1, ...V)).toEqual({ x: 1180, y: 0, w: 100, h: 100 });
  });
});
