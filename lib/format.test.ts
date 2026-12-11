import { describe, expect, it } from "vitest";
import { formatBytes, formatDuration } from "./format";

describe("formatDuration", () => {
  it("formats minutes and seconds", () => expect(formatDuration(75)).toBe("1:15"));
  it("formats hours", () => expect(formatDuration(3725)).toBe("1:02:05"));
  it("returns empty for unknown", () => expect(formatDuration(null)).toBe(""));
});

describe("formatBytes", () => {
  it("formats kilobytes", () => expect(formatBytes(1536)).toBe("1.5 KB"));
  it("formats megabytes", () => expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB"));
});
