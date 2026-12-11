import { describe, expect, it } from "vitest";
import { gifFilename } from "./filename";

describe("gifFilename", () => {
  it("swaps the extension for .gif", () => expect(gifFilename("holiday clip.mp4")).toBe("holiday clip.gif"));
  it("removes characters that break filenames", () => expect(gifFilename('a\\b/c:d*?"<>|.mov')).toBe("a b c d.gif"));
  it("falls back to gifly.gif", () => expect(gifFilename("")).toBe("gifly.gif"));
});
