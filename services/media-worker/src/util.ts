const RUNGS = [1080, 720, 480, 360] as const;

type Format = { height?: number | null; vcodec?: string | null };

/** Quality options to offer: every rung up to the best video height. */
export function pickQualities(formats: Format[]): number[] {
  const heights = formats
    .filter((f) => f.vcodec !== "none" && typeof f.height === "number" && f.height > 0)
    .map((f) => f.height as number);

  if (heights.length === 0) return [];

  const max = Math.max(...heights);
  const offered = RUNGS.filter((rung) => rung <= max);
  return offered.length > 0 ? [...offered] : [360];
}

/** A filename that is safe on Windows, macOS, Android and iOS. */
export function safeFilename(title: string | undefined): string {
  const cleaned = (title ?? "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim();

  return `${cleaned || "gifly-video"}.mp4`;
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
