import { describe, expect, it } from "vitest";
import { clampTrim, defaultTrim } from "./trim";

describe("clampTrim", () => {
  it("pulls the end in when moving start makes the clip longer than 15s", () => {
    expect(clampTrim({ start: 10, end: 40 }, 60, "start")).toEqual({ start: 10, end: 25 });
  });
  it("pushes start when moving end makes the clip longer than 15s", () => {
    expect(clampTrim({ start: 0, end: 30 }, 60, "end")).toEqual({ start: 15, end: 30 });
  });
  it("keeps end after start", () => {
    expect(clampTrim({ start: 20, end: 20 }, 60, "start")).toEqual({ start: 20, end: 21 });
  });
  it("stays within the video", () => {
    expect(clampTrim({ start: -5, end: 99 }, 8, "end")).toEqual({ start: 0, end: 8 });
  });
});

describe("defaultTrim", () => {
  it("selects the first 5 seconds, or the whole short video", () => {
    expect(defaultTrim(60)).toEqual({ start: 0, end: 5 });
    expect(defaultTrim(3.2)).toEqual({ start: 0, end: 3.2 });
  });
});
