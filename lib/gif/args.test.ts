import { describe, expect, it } from "vitest";
import { buildGifArgs, MAX_CLIP_SECONDS } from "./args";

const base = {
  input: "in.mp4",
  output: "out.gif",
  start: 2,
  end: 7,
  width: 480,
  fps: 15,
  crop: { x: 0, y: 0, w: 640, h: 360 },
};

describe("buildGifArgs", () => {
  it("seeks, trims and runs the HD palette filter chain", () => {
    expect(buildGifArgs(base)).toEqual([
      "-ss", "2", "-t", "5", "-i", "in.mp4",
      "-filter_complex",
      "[0:v]crop=640:360:0:0,fps=15,scale=480:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a",
      "-loop", "0", "out.gif",
    ]);
  });
  it("never upscales beyond the crop width", () => {
    const args = buildGifArgs({ ...base, width: 800, crop: { x: 0, y: 0, w: 320, h: 240 } });
    expect(args[7]).toContain("scale=320:-2");
  });
  it("rejects clips longer than 15 seconds", () => {
    expect(MAX_CLIP_SECONDS).toBe(15);
    expect(() => buildGifArgs({ ...base, start: 0, end: 16 })).toThrow("Clip must be 15 seconds or less");
  });
  it("rejects empty clips", () => {
    expect(() => buildGifArgs({ ...base, start: 5, end: 5 })).toThrow();
  });
});
