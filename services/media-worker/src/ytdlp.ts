import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import type { ServerResponse } from "node:http";

import { createSlots } from "./limits";
import { friendlyError, pickQualities } from "./util";

const YTDLP = process.env.YTDLP_PATH || "yt-dlp";
const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
export const BASE_ARGS = [
  "--no-playlist",
  "--playlist-items", "1",
  "--no-warnings",
  "--js-runtimes", "node",
  // Only real site extractors: the generic one would fetch any URL a redirect points to (SSRF).
  "--use-extractors", "default,-generic",
];

// Each yt-dlp run is a ~100 MB Python process; cap how many run at once on a small VM.
const ytdlpSlots = createSlots(Number(process.env.MAX_CONCURRENT_YTDLP ?? 4));

export type VideoInfo = {
  title: string;
  thumbnail: string | null;
  duration: number | null;
  qualities: number[];
};

type RawFormat = { width?: number | null; height?: number | null; vcodec?: string | null };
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

/**
 * Best video+audio whose shorter side is at most `height` (so portrait videos work too),
 * preferring H.264 + AAC because they play everywhere.
 */
export function selectionArgs(height: number): string[] {
  return ["-f", "bv*+ba/b", "-S", `res:${height},vcodec:h264,acodec:aac`];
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
    .filter((p): p is RawStream & { url: string } => typeof p.url === "string" && /^https?:\/\//i.test(p.url))
    .map((p) => ({ url: p.url, headers: p.http_headers ?? {} }));

  if (streams.length === 0) throw new Error("No downloadable stream was found.");
  return streams;
}

export function ffmpegArgs(streams: Stream[]): string[] {
  const inputs = streams.flatMap((s) => {
    const headers = Object.entries(s.headers)
      .map(([k, v]) => `${k}: ${v}\r\n`)
      .join("");
    return [
      "-protocol_whitelist", "https,http,tls,tcp,crypto,hls",
      ...(headers ? ["-headers", headers] : []),
      "-i", s.url,
    ];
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

function run(cmd: string, args: string[], timeoutMs: number, signal?: AbortSignal): Promise<string> {
  if (!ytdlpSlots.acquire()) {
    return Promise.reject(new Error("The server is busy. Please try again in a minute."));
  }
  return new Promise<string>((resolve, reject) => {
    const child = spawn(cmd, args, { signal });
    let out = "";
    let err = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err = (err + d).slice(-4000)));
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(new Error(e.name === "AbortError" ? "Cancelled." : `${cmd} could not start: ${e.message}`));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) return resolve(out);
      console.error(`${cmd} failed:`, err.slice(-500));
      reject(new Error(friendlyError(err)));
    });
  }).finally(() => ytdlpSlots.release());
}

export type DownloadDeps = {
  /** Picks the stream URL(s) for the requested quality. */
  resolve: (url: string, height: number, signal: AbortSignal) => Promise<Stream[]>;
  spawnFfmpeg: (args: string[]) => ChildProcessWithoutNullStreams;
  /** Sends an error before any video bytes were sent (JSON or an HTML page). */
  sendError?: (status: number, message: string) => void;
};

const defaultDeps: DownloadDeps = {
  resolve: async (url, height, signal) => {
    const out = await run(YTDLP, ["-J", ...BASE_ARGS, ...selectionArgs(height), url], 45_000, signal);
    return extractStreams(JSON.parse(out) as RawSelection);
  },
  spawnFfmpeg: (args) => spawn(FFMPEG, args),
};

/**
 * yt-dlp picks the stream URLs, ffmpeg fetches them and remuxes into a fragmented MP4
 * written straight to the HTTP response (no temp files). Every child process is killed
 * as soon as the browser goes away, and `onDone` runs exactly once.
 */
export async function streamDownload(
  url: string,
  height: number,
  res: ServerResponse,
  headers: Record<string, string>,
  onDone: () => void,
  deps: Partial<DownloadDeps> = {}
) {
  const { resolve, spawnFfmpeg } = { ...defaultDeps, ...deps };
  const sendError =
    deps.sendError ??
    ((status: number, message: string) => {
      res.writeHead(status, { "Content-Type": "application/json", ...corsOnly(headers) });
      res.end(JSON.stringify({ error: message }));
    });

  const abort = new AbortController();
  let ffmpeg: ChildProcessWithoutNullStreams | null = null;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    onDone();
  };

  // Registered before any await, so an early cancel is never missed.
  res.on("close", () => {
    abort.abort();
    ffmpeg?.kill("SIGKILL");
    finish();
  });

  let streams: Stream[];
  try {
    streams = await resolve(url, height, abort.signal);
  } catch (error) {
    if (!res.destroyed && !res.headersSent) sendError(422, (error as Error).message);
    return finish();
  }
  if (abort.signal.aborted || res.destroyed) return finish();

  const child = spawnFfmpeg(ffmpegArgs(streams));
  ffmpeg = child;
  let ffmpegErr = "";
  let ended = false;
  const end = (code: number | null) => {
    if (ended) return;
    ended = true;
    if (!res.headersSent) {
      console.error("ffmpeg failed:", ffmpegErr.slice(-500));
      if (!res.destroyed) sendError(422, "We couldn't prepare this video. Please try another quality.");
    } else if (code !== 0) {
      // Abort the transfer so the browser marks the download as failed instead of "complete".
      console.error("ffmpeg stopped mid-download:", ffmpegErr.slice(-500));
      res.destroy();
    } else {
      res.end();
    }
    finish();
  };

  child.stderr.on("data", (d) => (ffmpegErr = (ffmpegErr + d).slice(-4000)));
  child.on("error", (e) => {
    ffmpegErr += e.message;
    end(1);
  });
  child.stdout.once("data", (first) => {
    if (res.destroyed) return void child.kill("SIGKILL");
    res.writeHead(200, headers);
    res.write(first);
    child.stdout.pipe(res);
  });
  child.on("close", (code) => end(code));
}

function corsOnly(headers: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(headers).filter(([k]) => k.toLowerCase().startsWith("access-control"))
  );
}
