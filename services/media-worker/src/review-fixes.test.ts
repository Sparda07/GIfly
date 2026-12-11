import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { describe, expect, it, vi } from "vitest";

import { contentDisposition, errorPage, pickQualities, safeFilename, wantsHtml } from "./util";
import { extractStreams, ffmpegArgs, selectionArgs, streamDownload, BASE_ARGS } from "./ytdlp";

describe("review #1: titles with emoji at the cut point", () => {
  const title = "a".repeat(79) + "😀 more";
  it("never splits a character in half", () => {
    expect(() => encodeURIComponent(safeFilename(title))).not.toThrow();
  });
  it("builds a Content-Disposition header without throwing", () => {
    expect(() => contentDisposition(title)).not.toThrow();
  });
  it("percent-encodes RFC 5987 reserved characters", () => {
    expect(contentDisposition("Don't (stop)")).toContain("filename*=UTF-8''Don%27t%20%28stop%29.mp4");
  });
});

describe("review #5/#7: quality ladder", () => {
  it("uses the shorter side for portrait videos", () => {
    expect(pickQualities([{ width: 720, height: 1280 }])).toEqual([720, 480, 360]);
  });
  it("offers 360 when formats have no height but contain video", () => {
    expect(pickQualities([{ height: null, vcodec: "h264" }, { vcodec: "none" }])).toEqual([360]);
  });
  it("selects by resolution sort, preferring h264/aac", () => {
    expect(selectionArgs(720)).toEqual(["-f", "bv*+ba/b", "-S", "res:720,vcodec:h264,acodec:aac"]);
  });
});

describe("review #8: SSRF hardening", () => {
  it("disables yt-dlp's generic extractor", () => {
    expect(BASE_ARGS.join(" ")).toContain("--use-extractors default,-generic");
  });
  it("rejects non-http stream urls", () => {
    expect(() => extractStreams({ url: "file:///etc/passwd" })).toThrow();
  });
  it("restricts ffmpeg input protocols", () => {
    const args = ffmpegArgs([{ url: "https://v", headers: {} }]);
    expect(args.slice(args.indexOf("-protocol_whitelist"), args.indexOf("-protocol_whitelist") + 2)).toEqual([
      "-protocol_whitelist",
      "https,http,tls,tcp,crypto,hls",
    ]);
    expect(args.indexOf("-protocol_whitelist")).toBeLessThan(args.indexOf("-i"));
  });
});

describe("review #3: errors on page navigations", () => {
  it("detects browser navigations", () => {
    expect(wantsHtml({ "sec-fetch-dest": "document" })).toBe(true);
    expect(wantsHtml({ accept: "text/html,application/xhtml+xml" })).toBe(true);
    expect(wantsHtml({ accept: "*/*" })).toBe(false);
  });
  it("renders an escaped error page", () => {
    const html = errorPage("<b>bad</b>");
    expect(html).toContain("&lt;b&gt;bad&lt;/b&gt;");
    expect(html).not.toContain("<b>bad</b>");
  });
});

function fakeRes() {
  const res = new PassThrough() as PassThrough & { headersSent: boolean; writeHead: (s: number, h?: object) => void; statusCode?: number };
  res.headersSent = false;
  res.writeHead = (status: number) => {
    res.statusCode = status;
    res.headersSent = true;
  };
  res.resume();
  return res;
}

function fakeChild() {
  const child = new EventEmitter() as EventEmitter & { stdout: PassThrough; stderr: PassThrough; kill: ReturnType<typeof vi.fn> };
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  child.kill = vi.fn();
  return child;
}

describe("review #2/#4: streamDownload lifecycle", () => {
  it("does not start ffmpeg when the browser left during the yt-dlp step, and releases once", async () => {
    const res = fakeRes();
    const spawnFfmpeg = vi.fn();
    const onDone = vi.fn();
    let resolveStreams!: (s: { url: string; headers: Record<string, string> }[]) => void;
    const resolve = vi.fn(() => new Promise<{ url: string; headers: Record<string, string> }[]>((r) => (resolveStreams = r)));

    const done = streamDownload("https://youtu.be/x", 720, res as never, {}, onDone, { resolve, spawnFfmpeg });
    res.destroy();
    await new Promise((r) => setImmediate(r));
    resolveStreams([{ url: "https://v", headers: {} }]);
    await done;

    expect(spawnFfmpeg).not.toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect((resolve.mock.calls[0] as unknown[])[2]).toHaveProperty("aborted", true);
  });

  it("kills ffmpeg when the browser leaves mid-download", async () => {
    const res = fakeRes();
    const child = fakeChild();
    const onDone = vi.fn();
    await streamDownload("https://youtu.be/x", 720, res as never, {}, onDone, {
      resolve: async () => [{ url: "https://v", headers: {} }],
      spawnFfmpeg: () => child as never,
    });
    child.stdout.write(Buffer.from("data"));
    await new Promise((r) => setImmediate(r));
    res.destroy();
    await new Promise((r) => setImmediate(r));
    expect(child.kill).toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("aborts the response when ffmpeg fails after the download started", async () => {
    const res = fakeRes();
    const child = fakeChild();
    await streamDownload("https://youtu.be/x", 720, res as never, {}, () => {}, {
      resolve: async () => [{ url: "https://v", headers: {} }],
      spawnFfmpeg: () => child as never,
    });
    child.stdout.write(Buffer.from("data"));
    await new Promise((r) => setImmediate(r));
    child.emit("close", 1);
    await new Promise((r) => setImmediate(r));
    expect(res.destroyed).toBe(true);
  });
});
