import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { createRateLimiter, createSlots } from "./limits";
import { verifyToken } from "./token";
import { contentDisposition, errorPage, isAllowedUrl, wantsHtml } from "./util";
import { getInfo, streamDownload } from "./ytdlp";

const PORT = Number(process.env.PORT ?? 8787);
const SECRET = process.env.WORKER_SECRET ?? "";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGIN ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
const MAX_DURATION_SECONDS = Number(process.env.MAX_DURATION_SECONDS ?? 3600);

if (SECRET.length < 16) {
  console.error("WORKER_SECRET must be set (at least 16 characters).");
  process.exit(1);
}

const allowRequest = createRateLimiter(20, 60_000);
const slots = createSlots(Number(process.env.MAX_CONCURRENT_DOWNLOADS ?? 3));

function cors(req: IncomingMessage): Record<string, string> {
  const origin = req.headers.origin;
  if (!origin) return {};
  if (ALLOWED_ORIGINS.length > 0 && !ALLOWED_ORIGINS.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Expose-Headers": "Content-Disposition",
    Vary: "Origin",
  };
}

function json(req: IncomingMessage, res: ServerResponse, status: number, body: { error?: string } | object) {
  if (res.headersSent || res.destroyed) return;
  const error = "error" in body ? (body as { error?: string }).error : undefined;
  // A clicked download link is a page navigation: show a readable page, not raw JSON.
  if (error && wantsHtml(req.headers as { accept?: string; "sec-fetch-dest"?: string })) {
    res.writeHead(status, { "Content-Type": "text/html; charset=utf-8", ...cors(req) });
    res.end(errorPage(error));
    return;
  }
  res.writeHead(status, { "Content-Type": "application/json", ...cors(req) });
  res.end(JSON.stringify(body));
}

function tooLongMessage() {
  return `Videos longer than ${Math.round(MAX_DURATION_SECONDS / 60)} minutes aren't supported.`;
}

function clientIp(req: IncomingMessage) {
  const forwarded = req.headers["x-forwarded-for"];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim();
  return first || req.socket.remoteAddress || "unknown";
}

/** Shared checks for /info and /download. Returns the video URL or null (response already sent). */
function authorize(req: IncomingMessage, res: ServerResponse, params: URLSearchParams) {
  if (!allowRequest(clientIp(req))) {
    json(req, res, 429, { error: "Too many requests. Please wait a minute." });
    return null;
  }
  const url = params.get("url") ?? "";
  const token = params.get("token") ?? "";
  if (!isAllowedUrl(url)) {
    json(req, res, 400, { error: "This link isn't supported." });
    return null;
  }
  if (!verifyToken(url, token, SECRET)) {
    json(req, res, 401, { error: "This link expired. Please paste it again." });
    return null;
  }
  return url;
}

async function handleInfo(req: IncomingMessage, res: ServerResponse, params: URLSearchParams) {
  const url = authorize(req, res, params);
  if (!url) return;
  try {
    const info = await getInfo(url);
    if (info.duration && info.duration > MAX_DURATION_SECONDS) {
      return json(req, res, 422, { error: tooLongMessage() });
    }
    json(req, res, 200, info);
  } catch (error) {
    json(req, res, 422, { error: (error as Error).message });
  }
}

async function handleDownload(req: IncomingMessage, res: ServerResponse, params: URLSearchParams) {
  const url = authorize(req, res, params);
  if (!url) return;

  const height = Number(params.get("q") ?? 720);
  if (![1080, 720, 480, 360].includes(height)) {
    return json(req, res, 400, { error: "Unknown quality." });
  }

  let title: string;
  try {
    const info = await getInfo(url);
    if (info.duration && info.duration > MAX_DURATION_SECONDS) {
      return json(req, res, 422, { error: tooLongMessage() });
    }
    title = info.title;
  } catch (error) {
    return json(req, res, 422, { error: (error as Error).message });
  }

  if (!slots.acquire()) {
    return json(req, res, 503, { error: "The server is busy. Please try again in a minute." });
  }

  let released = false;
  const release = () => {
    if (!released) {
      released = true;
      slots.release();
    }
  };
  try {
    await streamDownload(
      url,
      height,
      res,
      {
        "Content-Type": "video/mp4",
        "Content-Disposition": contentDisposition(title),
        "Cache-Control": "no-store",
        ...cors(req),
      },
      release,
      { sendError: (status, message) => json(req, res, status, { error: message }) }
    );
  } catch (error) {
    release();
    throw error;
  }
}

/** Never let one bad request crash the whole worker. */
function guard(req: IncomingMessage, res: ServerResponse, handler: Promise<void>) {
  handler.catch((error) => {
    console.error("Unexpected error:", error);
    if (!res.headersSent) json(req, res, 500, { error: "Something went wrong. Please try again." });
    else res.destroy();
  });
}

process.on("unhandledRejection", (reason) => console.error("Unhandled rejection:", reason));

createServer((req, res) => {
  const { pathname, searchParams } = new URL(req.url ?? "/", "http://worker");

  if (req.method === "OPTIONS") {
    res.writeHead(204, { ...cors(req), "Access-Control-Allow-Methods": "GET", "Access-Control-Max-Age": "86400" });
    return res.end();
  }
  if (req.method !== "GET") return json(req, res, 405, { error: "Method not allowed." });

  if (pathname === "/") return json(req, res, 200, { status: "ok" });
  if (pathname === "/info") return guard(req, res, handleInfo(req, res, searchParams));
  if (pathname === "/download") return guard(req, res, handleDownload(req, res, searchParams));

  json(req, res, 404, { error: "Not found." });
}).listen(PORT, () => {
  console.log(`GIFLY media worker listening on port ${PORT}`);
});
