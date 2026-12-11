const RUNGS = [1080, 720, 480, 360] as const;

type Format = { width?: number | null; height?: number | null; vcodec?: string | null };

/**
 * Quality options to offer: every rung up to the best video resolution.
 * "720p" means the shorter side, so portrait Shorts/Reels are ranked like landscape video.
 */
export function pickQualities(formats: Format[]): number[] {
  const video = formats.filter((f) => f.vcodec !== "none");
  const sizes = video
    .filter((f) => typeof f.height === "number" && f.height > 0)
    .map((f) => (typeof f.width === "number" && f.width > 0 ? Math.min(f.width, f.height!) : f.height!));

  if (sizes.length === 0) {
    // Some Facebook/Instagram formats carry no size info but still download fine.
    return video.some((f) => f.vcodec) ? [360] : [];
  }

  const max = Math.max(...sizes);
  const offered = RUNGS.filter((rung) => rung <= max);
  return offered.length > 0 ? [...offered] : [360];
}

/** A filename that is safe on Windows, macOS, Android and iOS. */
export function safeFilename(title: string | undefined): string {
  const cleaned = Array.from(
    (title ?? "")
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  )
    .slice(0, 80) // by code point, so emoji are never cut in half
    .join("")
    .replace(/[\ud800-\udfff]/g, "") // drop any lone surrogate from the source title
    .trim();

  return `${cleaned || "gifly-video"}.mp4`;
}

/** RFC 6266 header with an ASCII fallback and a UTF-8 name for modern browsers. */
export function contentDisposition(title: string | undefined): string {
  const name = safeFilename(title);
  const ascii = name.replace(/[^\x20-\x7e]/g, "_");
  const utf8 = encodeURIComponent(name).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}

/** True when the request is a normal page navigation (e.g. clicking a download link). */
export function wantsHtml(headers: { accept?: string; "sec-fetch-dest"?: string }): boolean {
  return headers["sec-fetch-dest"] === "document" || (headers.accept ?? "").includes("text/html");
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** A small page shown instead of raw JSON when a download link fails. */
export function errorPage(message: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Download failed · GIFLY</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#0b0a0f;color:#f4f4f5}main{max-width:28rem;padding:2rem;text-align:center}p{color:#a1a1aa;line-height:1.6}button{margin-top:1rem;padding:.75rem 1.25rem;border:0;border-radius:.75rem;background:#fff;color:#18181b;font-weight:600;cursor:pointer}</style></head>
<body><main><h1>Download failed</h1><p>${escapeHtml(message)}</p><button onclick="history.back()">Go back</button></main></body></html>`;
}

const ALLOWED_DOMAINS = [
  "youtube.com",
  "youtu.be",
  "facebook.com",
  "fb.watch",
  "instagram.com",
  "x.com",
  "twitter.com",
];

export function isAllowedUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname.toLowerCase();
    return ALLOWED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

/** Turn yt-dlp stderr into a message a normal person understands. */
export function friendlyError(stderr: string): string {
  const text = stderr.toLowerCase();

  if (text.includes("not a bot") || text.includes("sign in to confirm")) {
    return "YouTube is blocking our server right now. Please try again later.";
  }
  if (text.includes("private")) {
    return "This video is private, so it can't be downloaded.";
  }
  if (text.includes("login") || text.includes("log in") || text.includes("cookies")) {
    return "This video needs a login to view, so it can't be downloaded.";
  }
  if (text.includes("unavailable") || text.includes("not found") || text.includes("404")) {
    return "This video is unavailable or was removed.";
  }
  if (text.includes("no video") || text.includes("there is no video")) {
    return "No video was found at this link.";
  }
  return "We couldn't fetch this video. Check the link and try again.";
}
