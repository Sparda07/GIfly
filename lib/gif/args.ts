import type { Crop } from "./crop";

export const MAX_CLIP_SECONDS = 15;

export type GifOptions = {
  input: string;
  output: string;
  start: number;
  end: number;
  crop: Crop;
  width: number;
  fps: number;
};

const num = (n: number) => String(Math.round(n * 1000) / 1000);

/** ffmpeg arguments for a high-quality GIF: per-clip palette + sierra dithering. */
export function buildGifArgs(o: GifOptions): string[] {
  const duration = o.end - o.start;
  if (!(duration > 0)) throw new Error("Choose a start and end for your clip.");
  if (duration > MAX_CLIP_SECONDS + 1e-6) {
    throw new Error(`Clip must be ${MAX_CLIP_SECONDS} seconds or less`);
  }

  const width = Math.min(o.width, o.crop.w);
  const { x, y, w, h } = o.crop;
  const filter =
    `[0:v]crop=${w}:${h}:${x}:${y},fps=${o.fps},scale=${width}:-2:flags=lanczos,split[a][b];` +
    `[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a`;

  return ["-ss", num(o.start), "-t", num(duration), "-i", o.input, "-filter_complex", filter, "-loop", "0", o.output];
}
