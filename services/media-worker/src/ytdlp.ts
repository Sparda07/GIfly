import { spawn } from "node:child_process";
import type { ServerResponse } from "node:http";

import { friendlyError, pickQualities } from "./util";

const YTDLP = process.env.YTDLP_PATH || "yt-dlp";
const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
const BASE_ARGS = ["--no-playlist", "--playlist-items", "1", "--no-warnings", "--js-runtimes", "node"];

export type VideoInfo = {
  title: string;
  thumbnail: string | null;
  duration: number | null;
  qualities: number[];
};

type RawFormat = { height?: number | null; vcodec?: string | null };
type RawInfo = {
  _type?: string;
  title?: string;
  thumbnail?: string;
  duration?: number;
  height?: number;
  url?: string;
  formats?: RawFormat[];
  entries?: RawInfo[];
};

/** Prefer H.264 + AAC (plays everywhere), then anything at or below the height. */
export function formatSelector(height: number): string {
  const h = `[height<=${height}]`;
  return [
    `bv*${h}[vcodec^=avc1]+ba[ext=m4a]`,
    `bv*${h}[ext=mp4]+ba[ext=m4a]`,
    `b${h}[ext=mp4]`,
    `bv*${h}+ba`,
    `b${h}`,
    "b",
  ].join("/");
}

export function parseInfo(raw: RawInfo): VideoInfo {
  const item = raw._type === "playlist" && raw.entries?.[0] ? raw.entries[0] : raw;
  const formats = item.formats?.length ? item.formats : [{ height: item.height ?? 360 }];

  return {
    title: item.title || raw.title || "video",
    thumbnail: item.thumbnail || raw.thumbnail || null,
    duration: typeof item.duration === "number" ? Math.round(item.duration) : null,
    qualities: pickQualities(formats),
  };
}

const infoCache = new Map<string, { at: number; info: VideoInfo }>();
const INFO_TTL = 10 * 60 * 1000;

export async function getInfo(url: string): Promise<VideoInfo> {
  const cached = infoCache.get(url);
  if (cached && Date.now() - cached.at < INFO_TTL) return cached.info;

  const out = await run(YTDLP, ["-J", ...BASE_ARGS, url], 45_000);
  let info: VideoInfo;
  try {
    info = parseInfo(JSON.parse(out) as RawInfo);
  } catch {
    throw new Error("We couldn't read this video's details.");
  }
  infoCache.set(url, { at: Date.now(), info });
  if (infoCache.size > 500) infoCache.delete(infoCache.keys().next().value!);
  return info;
}

export type Stream = { url: string; headers: Record<string, string> };
type RawStream = { url?: string; http_headers?: Record<string, string> };
type RawSelection = RawStream & { requested_formats?: RawStream[]; entries?: RawSelection[] };

/** The media URL(s) yt-dlp selected: one progressive file, or video + audio. */
export function extractStreams(raw: RawSelection): Stream[] {
  const item = raw.entries?.[0] ?? raw;
  const parts = item.requested_formats?.length ? item.requested_formats : [item];
  const streams = parts
    .filter((p): p is RawStream & { url: string } => typeof p.url === "string" && p.url.length > 0)
    .map((p) => ({ url: p.url, headers: p.http_headers ?? {} }));

  if (streams.length === 0) throw new Error("No downloadable stream was found.");
  return streams;
}

export function ffmpegArgs(streams: Stream[]): string[] {
  const inputs = streams.flatMap((s) => {
    const headers = Object.entries(s.headers)
      .map(([k, v]) => `${k}: ${v}\r\n`)
      .join("");
    return [...(headers ? ["-headers", headers] : []), "-i", s.url];
  });
  const maps =
    streams.length > 1
      ? ["-map", "0:v:0", "-map", "1:a:0"]
      : ["-map", "0:v:0", "-map", "0:a:0?"];

  return [
    "-hide_banner", "-loglevel", "error",
    ...inputs,
    ...maps,
    "-c", "copy",
    "-movflags", "frag_keyframe+empty_moov+default_base_moof",
    "-f", "mp4", "pipe:1",
  ];
}

function run(cmd: string, args: string[], timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args);
    let out = "";
    let err = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err = (err + d).slice(-4000)));
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(new Error(`${cmd} could not start: ${e.message}`));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) return resolve(out);
      console.error(`${cmd} failed:`, err.slice(-500));
      reject(new Error(friendlyError(err)));
    });
  });
}

/**
 * yt-dlp picks the stream URLs, ffmpeg fetches them and remuxes into a
 * fragmented MP4 written straight to the HTTP response (no temp files).
 */
export async function streamDownload(
  url: string,
  height: number,
  res: ServerResponse,
  headers: Record<string, string>,
  onDone: () => void
) {
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    onDone();
  };
  res.on("close", finish);

  let streams: Stream[];
  try {
    const out = await run(YTDLP, ["-J", ...BASE_ARGS, "-f", formatSelector(height), url], 45_000);
    streams = extractStreams(JSON.parse(out) as RawSelection);
  } catch (error) {
    res.writeHead(422, { "Content-Type": "application/json", ...corsOnly(headers) });
    res.end(JSON.stringify({ error: (error as Error).message }));
    return finish();
  }

  const ffmpeg = spawn(FFMPEG, ffmpegArgs(streams));
  let ffmpegErr = "";
  ffmpeg.stderr.on("data", (d) => (ffmpegErr = (ffmpegErr + d).slice(-4000)));
  ffmpeg.on("error", (e) => (ffmpegErr += e.message));

  ffmpeg.stdout.once("data", (first) => {
    res.writeHead(200, headers);
    res.write(first);
    ffmpeg.stdout.pipe(res);
  });

  ffmpeg.on("close", () => {
    if (!res.headersSent) {
      console.error("ffmpeg failed:", ffmpegErr.slice(-500));
      res.writeHead(422, { "Content-Type": "application/json", ...corsOnly(headers) });
      res.end(JSON.stringify({ error: "We couldn't prepare this video. Please try another quality." }));
    } else {
      res.end();
    }
    finish();
  });

  res.on("close", () => ffmpeg.kill("SIGKILL"));
}

function corsOnly(headers: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(headers).filter(([k]) => k.toLowerCase().startsWith("access-control"))
  );
}
