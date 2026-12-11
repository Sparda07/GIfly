import { MAX_CLIP_SECONDS } from "./args";

export type Trim = { start: number; end: number };

const round = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

export function defaultTrim(duration: number): Trim {
  return { start: 0, end: round(Math.min(duration, 5)) };
}

/** Keeps 0 ≤ start < end ≤ duration and end − start ≤ 15 s, moving the handle the user didn't touch. */
export function clampTrim(trim: Trim, duration: number, changed: "start" | "end"): Trim {
  let start = clamp(trim.start, 0, Math.max(0, duration - 0.1));
  let end = clamp(trim.end, 0.1, duration);

  if (changed === "start") {
    if (end <= start) end = Math.min(duration, start + 1);
    if (end - start > MAX_CLIP_SECONDS) end = start + MAX_CLIP_SECONDS;
  } else {
    if (end <= start) start = Math.max(0, end - 1);
    if (end - start > MAX_CLIP_SECONDS) start = end - MAX_CLIP_SECONDS;
  }
  return { start: round(start), end: round(end) };
}
