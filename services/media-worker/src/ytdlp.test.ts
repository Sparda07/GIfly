import { describe, expect, it } from "vitest";
import { extractStreams, ffmpegArgs, formatSelector, parseInfo } from "./ytdlp";

describe("formatSelector", () => {
  it("prefers h264 + m4a under the requested height, with fallbacks", () => {
    const s = formatSelector(720);
    expect(s.startsWith("bv*[height<=720][vcodec^=avc1]+ba[ext=m4a]")).toBe(true);
    expect(s.endsWith("/b")).toBe(true);
  });
});

describe("parseInfo", () => {
  it("reads title, thumbnail, duration and qualities", () => {
    expect(
      parseInfo({
        title: "Clip",
        thumbnail: "https://i.ytimg.com/x.jpg",
        duration: 61.4,
        formats: [{ height: 720 }, { height: 360 }],
      })
    ).toEqual({
      title: "Clip",
      thumbnail: "https://i.ytimg.com/x.jpg",
      duration: 61,
      qualities: [720, 480, 360],
    });
  });
  it("uses the first entry of a playlist-like result (instagram carousels)", () => {
    const info = parseInfo({
      _type: "playlist",
      title: "Post",
      entries: [{ title: "First", formats: [{ height: 1080 }] }],
    });
    expect(info.title).toBe("First");
    expect(info.qualities[0]).toBe(1080);
  });
  it("uses the top-level height when there are no formats", () => {
    expect(parseInfo({ title: "t", url: "https://v.mp4", height: 480 }).qualities).toEqual([480, 360]);
  });
});

describe("extractStreams", () => {
  it("returns video and audio urls with headers for merged formats", () => {
    expect(
      extractStreams({
        requested_formats: [
          { url: "https://v", http_headers: { "User-Agent": "UA" } },
          { url: "https://a", http_headers: {} },
        ],
      })
    ).toEqual([
      { url: "https://v", headers: { "User-Agent": "UA" } },
      { url: "https://a", headers: {} },
    ]);
  });
  it("returns the single url for progressive formats", () => {
    expect(extractStreams({ url: "https://p.mp4" })).toEqual([{ url: "https://p.mp4", headers: {} }]);
  });
  it("throws when there is nothing to download", () => {
    expect(() => extractStreams({})).toThrow();
  });
});

describe("ffmpegArgs", () => {
  it("maps video from the first input and audio from the second into fragmented mp4", () => {
    const args = ffmpegArgs([
      { url: "https://v", headers: { "User-Agent": "UA" } },
      { url: "https://a", headers: {} },
    ]);
    expect(args).toEqual([
      "-hide_banner", "-loglevel", "error",
      "-headers", "User-Agent: UA\r\n", "-i", "https://v",
      "-i", "https://a",
      "-map", "0:v:0", "-map", "1:a:0",
      "-c", "copy",
      "-movflags", "frag_keyframe+empty_moov+default_base_moof",
      "-f", "mp4", "pipe:1",
    ]);
  });
  it("keeps all streams of a single progressive input", () => {
    const args = ffmpegArgs([{ url: "https://p.mp4", headers: {} }]);
    expect(args).toContain("0:v:0");
    expect(args).toContain("0:a:0?");
  });
});
