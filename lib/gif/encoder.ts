import type { FFmpeg } from "@ffmpeg/ffmpeg";

import { buildGifArgs, type GifOptions } from "./args";

// Single-thread core: multi-thread needs COOP/COEP headers, which break Clerk and embeds.
// Served from jsDelivr so it doesn't use the site's own bandwidth.
const CORE_BASE = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm";

// The wrapper is served from our own origin (see scripts/vendor-ffmpeg.mjs): its web worker
// must be same-origin, and Turbopack can't bundle it.
const WRAPPER_URL = "/vendor/ffmpeg/index.js";

let instance: Promise<FFmpeg> | null = null;

/** Downloads (~30 MB, cached by the browser afterwards) and starts ffmpeg.wasm once per page. */
export function loadEncoder(): Promise<FFmpeg> {
  instance ??= (async () => {
    const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
      import(/* turbopackIgnore: true */ /* webpackIgnore: true */ WRAPPER_URL) as Promise<
        typeof import("@ffmpeg/ffmpeg")
      >,
      import("@ffmpeg/util"),
    ]);
    const ffmpeg = new FFmpeg();
    await ffmpeg.load({
      coreURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, "application/wasm"),
    });
    return ffmpeg;
  })().catch((error) => {
    instance = null; // allow a retry after a network failure
    throw error;
  });
  return instance;
}

export async function encodeGif(
  source: Blob,
  options: Omit<GifOptions, "input" | "output">,
  onProgress: (ratio: number) => void
): Promise<Blob> {
  const ffmpeg = await loadEncoder();
  const input = "input";
  const output = "output.gif";
  const args = buildGifArgs({ ...options, input, output });

  const handler = ({ progress }: { progress: number }) => {
    if (Number.isFinite(progress)) onProgress(Math.min(Math.max(progress, 0), 1));
  };
  ffmpeg.on("progress", handler);

  try {
    await ffmpeg.writeFile(input, new Uint8Array(await source.arrayBuffer()));
    const code = await ffmpeg.exec(args);
    if (code !== 0) throw new Error("This video format couldn't be converted. Try an MP4 file.");
    const data = await ffmpeg.readFile(output);
    if (typeof data === "string" || data.length === 0) throw new Error("The GIF came out empty. Try a different clip.");
    return new Blob([new Uint8Array(data)], { type: "image/gif" });
  } finally {
    ffmpeg.off("progress", handler);
    await ffmpeg.deleteFile(input).catch(() => {});
    await ffmpeg.deleteFile(output).catch(() => {});
  }
}
