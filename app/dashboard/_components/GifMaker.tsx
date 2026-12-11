"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownToLine, Loader2, Pencil, RotateCcw, Sparkles } from "lucide-react";

import { formatBytes } from "@/lib/format";
import { applyAspect, type Crop } from "@/lib/gif/crop";
import { encodeGif, loadEncoder } from "@/lib/gif/encoder";
import { gifFilename } from "@/lib/gif/filename";
import { defaultTrim, type Trim } from "@/lib/gif/trim";
import CropBox from "./CropBox";
import SourcePicker, { type Source } from "./SourcePicker";
import TrimControls from "./TrimControls";

const ASPECTS: { label: string; value: number | null }[] = [
  { label: "Free", value: null },
  { label: "1:1", value: 1 },
  { label: "4:5", value: 4 / 5 },
  { label: "16:9", value: 16 / 9 },
  { label: "9:16", value: 9 / 16 },
];
const WIDTHS = [320, 480, 640, 800];
const FPS = [10, 15, 20, 24];

type Meta = { duration: number; w: number; h: number };
type Status =
  | { kind: "idle" }
  | { kind: "working"; progress: number | null }
  | { kind: "done"; size: number }
  | { kind: "error"; message: string };

function useObjectUrl(blob: Blob | null) {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  return url;
}

export default function GifMaker() {
  const [source, setSource] = useState<Source | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [trim, setTrim] = useState<Trim>({ start: 0, end: 0 });
  const [crop, setCrop] = useState<Crop>({ x: 0, y: 0, w: 0, h: 0 });
  const [aspect, setAspect] = useState<number | null>(null);
  const [width, setWidth] = useState(480);
  const [fps, setFps] = useState(15);
  const [currentTime, setCurrentTime] = useState(0);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [videoError, setVideoError] = useState("");
  const [gif, setGif] = useState<Blob | null>(null);
  const video = useRef<HTMLVideoElement>(null);

  const videoUrl = useObjectUrl(source?.blob ?? null);
  const gifUrl = useObjectUrl(gif);

  function pick(next: Source) {
    setSource(next);
    setMeta(null);
    setGif(null);
    setVideoError("");
    setStatus({ kind: "idle" });
    loadEncoder().catch(() => {}); // start downloading the encoder while the user edits
  }

  function onLoadedMetadata() {
    const v = video.current;
    if (!v || !v.videoWidth || !Number.isFinite(v.duration)) {
      setVideoError("This browser can't play this video. Please try an MP4 file.");
      return;
    }
    const m = { duration: v.duration, w: v.videoWidth, h: v.videoHeight };
    setMeta(m);
    setTrim(defaultTrim(m.duration));
    setCrop({ x: 0, y: 0, w: m.w, h: m.h });
    setAspect(null);
    setWidth(m.w >= 480 ? 480 : 320);
  }

  function onTimeUpdate() {
    const v = video.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    if (v.currentTime >= trim.end || v.currentTime < trim.start - 0.25) v.currentTime = trim.start;
  }

  function chooseAspect(value: number | null) {
    if (!meta) return;
    setAspect(value);
    setCrop(applyAspect({ x: 0, y: 0, w: meta.w, h: meta.h }, value, meta.w, meta.h));
  }

  async function make() {
    if (!source || !meta) return;
    setGif(null);
    setStatus({ kind: "working", progress: null });
    video.current?.pause();
    try {
      const result = await encodeGif(source.blob, { start: trim.start, end: trim.end, crop, width, fps }, (p) =>
        setStatus({ kind: "working", progress: p })
      );
      setGif(result);
      setStatus({ kind: "done", size: result.size });
    } catch (e) {
      setStatus({
        kind: "error",
        message: (e as Error).message || "Something went wrong while making your GIF.",
      });
    }
  }

  function reset() {
    setSource(null);
    setMeta(null);
    setGif(null);
    setStatus({ kind: "idle" });
  }

  if (!source || !videoUrl) return <SourcePicker onPick={pick} />;

  const working = status.kind === "working";
  const pill = (active: boolean) =>
    `rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
        : "border-zinc-900/10 hover:border-zinc-900/30 dark:border-white/10 dark:hover:border-white/30"
    }`;

  // RESULT VIEW
  if (status.kind === "done" && gifUrl) {
    return (
      <div className="mx-auto max-w-3xl text-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob: URL */}
        <img src={gifUrl} alt="Your GIF" className="mx-auto max-h-[60vh] rounded-2xl border border-zinc-900/10 dark:border-white/10" />
        <p className="mt-4 text-sm text-zinc-500">
          {formatBytes(status.size)} · {Math.min(width, crop.w)}px wide · {fps} fps
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <a
            href={gifUrl}
            download={gifFilename(source.name)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 px-6 font-semibold text-white shadow-lg shadow-fuchsia-600/25 hover:brightness-110"
          >
            <ArrowDownToLine className="size-4" aria-hidden /> Download GIF
          </a>
          <button
            type="button"
            onClick={() => setStatus({ kind: "idle" })}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-zinc-900/10 px-5 font-semibold hover:bg-zinc-900/5 dark:border-white/10 dark:hover:bg-white/10"
          >
            <Pencil className="size-4" aria-hidden /> Edit again
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center gap-2 rounded-xl px-5 font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
          >
            <RotateCcw className="size-4" aria-hidden /> New video
          </button>
        </div>
      </div>
    );
  }

  // EDITOR VIEW
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        <div
          className="relative mx-auto w-full overflow-hidden rounded-2xl bg-black"
          style={meta ? { aspectRatio: `${meta.w} / ${meta.h}`, maxHeight: "65vh", maxWidth: `calc(65vh * ${meta.w / meta.h})` } : undefined}
        >
          <video
            ref={video}
            src={videoUrl}
            className="block h-full w-full"
            muted
            playsInline
            autoPlay
            loop
            onLoadedMetadata={onLoadedMetadata}
            onTimeUpdate={onTimeUpdate}
            onError={() => setVideoError("This browser can't play this video. Please try an MP4 file.")}
          />
          {meta && <CropBox videoW={meta.w} videoH={meta.h} crop={crop} aspect={aspect} onChange={setCrop} />}
        </div>
        <p className="mt-3 text-center text-xs text-zinc-500">
          Drag the box to move it, drag a corner to resize. Only the selected part becomes the GIF.
        </p>
        {videoError && (
          <p role="alert" className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            {videoError}{" "}
            <button type="button" onClick={reset} className="font-semibold underline">
              Choose another video
            </button>
          </p>
        )}
      </div>

      <aside className="flex flex-col gap-6 rounded-2xl border border-zinc-900/10 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
        {meta ? (
          <>
            <TrimControls
              duration={meta.duration}
              trim={trim}
              currentTime={currentTime}
              onChange={(t) => {
                setTrim(t);
                if (video.current) video.current.currentTime = t.start;
              }}
            />

            <div>
              <h3 className="text-sm font-semibold">Crop</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {ASPECTS.map((a) => (
                  <button key={a.label} type="button" className={pill(aspect === a.value)} onClick={() => chooseAspect(a.value)}>
                    {a.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                {crop.w}×{crop.h}px selected
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold">
                Size <span className="font-normal text-zinc-500">· GIF will be {Math.min(width, crop.w)}px wide</span>
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {WIDTHS.map((w) => (
                  <button key={w} type="button" disabled={w > crop.w} className={`${pill(width === w)} disabled:opacity-40`} onClick={() => setWidth(w)}>
                    {w}px
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold">Smoothness</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {FPS.map((f) => (
                  <button key={f} type="button" className={pill(fps === f)} onClick={() => setFps(f)}>
                    {f} fps
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-zinc-500">Bigger size and more fps look better but make a larger file.</p>
            </div>

            <div className="mt-auto">
              <button
                type="button"
                onClick={make}
                disabled={working}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 font-semibold text-white shadow-lg shadow-fuchsia-600/25 hover:brightness-110 disabled:opacity-70"
              >
                {working ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
                {working ? "Making your GIF…" : "Make GIF"}
              </button>
              {working && (
                <div className="mt-3">
                  <div className="h-1.5 overflow-hidden rounded-full bg-zinc-900/10 dark:bg-white/10">
                    <div
                      className={`h-full rounded-full bg-fuchsia-600 transition-[width] ${status.progress == null ? "w-1/3 animate-pulse" : ""}`}
                      style={status.progress == null ? undefined : { width: `${Math.round(status.progress * 100)}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-zinc-500">
                    {status.progress == null
                      ? "Loading the GIF engine (first time only)…"
                      : `${Math.round(status.progress * 100)}% — this runs on your device, keep this tab open.`}
                  </p>
                </div>
              )}
              {status.kind === "error" && (
                <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
                  {status.message}
                </p>
              )}
              <button type="button" onClick={reset} className="mt-3 w-full text-center text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
                Choose a different video
              </button>
            </div>
          </>
        ) : (
          !videoError && (
            <p className="flex items-center gap-2 text-sm text-zinc-500">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Loading video…
            </p>
          )
        )}
      </aside>
    </div>
  );
}
