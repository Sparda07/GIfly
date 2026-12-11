"use client";

import { useRef, useState, type FormEvent } from "react";
import { Link2, Loader2, Upload } from "lucide-react";

import { downloadHref, fetchVideo } from "@/lib/download/client";
import { detectPlatform } from "@/lib/platform/detect";

export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const MAX_LINK_SECONDS = 5 * 60;
const ACCEPT = "video/mp4,video/webm,video/quicktime";

export type Source = { blob: Blob; name: string };

export default function SourcePicker({ onPick }: { onPick: (source: Source) => void }) {
  const [tab, setTab] = useState<"upload" | "link">("upload");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [url, setUrl] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  function pickFile(file: File | undefined) {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("video/")) return setError("Please choose a video file (MP4, WebM or MOV).");
    if (file.size > MAX_UPLOAD_BYTES) return setError("This video is larger than 100 MB. Please choose a shorter one.");
    onPick({ blob: file, name: file.name });
  }

  async function fromLink(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!detectPlatform(url)) return setError("Paste a YouTube, Facebook, Instagram or X link.");

    setBusy(true);
    try {
      const video = await fetchVideo(url);
      if (video.duration && video.duration > MAX_LINK_SECONDS) {
        throw new Error("For GIFs, please use a video shorter than 5 minutes.");
      }
      const height = video.qualities.includes(480) ? 480 : video.qualities.at(-1) ?? 360;
      const response = await fetch(downloadHref(video.ticket, height));
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "We couldn't download this video.");
      }
      const blob = await response.blob();
      if (blob.size > MAX_UPLOAD_BYTES) throw new Error("This video is too large for the GIF maker.");
      onPick({ blob, name: video.title });
    } catch (e) {
      setError((e as Error).message || "We couldn't download this video.");
    } finally {
      setBusy(false);
    }
  }

  const tabClass = (active: boolean) =>
    `flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
      active ? "bg-white shadow-sm dark:bg-white/10" : "text-zinc-500 hover:text-zinc-800 dark:hover:text-white"
    }`;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex gap-1 rounded-xl bg-zinc-900/5 p-1 dark:bg-white/5" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "upload"} className={tabClass(tab === "upload")} onClick={() => setTab("upload")}>
          Upload video
        </button>
        <button type="button" role="tab" aria-selected={tab === "link"} className={tabClass(tab === "link")} onClick={() => setTab("link")}>
          From a link
        </button>
      </div>

      {tab === "upload" ? (
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pickFile(e.dataTransfer.files[0]);
          }}
          className={`mt-4 flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-16 text-center transition-colors ${
            dragging
              ? "border-fuchsia-500 bg-fuchsia-500/5"
              : "border-zinc-900/15 hover:border-fuchsia-500/60 dark:border-white/15"
          }`}
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400">
            <Upload className="size-6" aria-hidden />
          </span>
          <span className="font-semibold">Drop a video here or tap to choose</span>
          <span className="text-sm text-zinc-500">MP4, WebM or MOV · up to 100 MB</span>
          <input
            ref={fileInput}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
        </button>
      ) : (
        <form onSubmit={fromLink} className="mt-4 flex flex-col gap-2 rounded-2xl border border-zinc-900/10 bg-white p-2 sm:flex-row dark:border-white/10 dark:bg-white/[0.04]">
          <label className="flex min-w-0 flex-1 items-center gap-3 px-3">
            <Link2 className="size-5 shrink-0 text-zinc-400" aria-hidden />
            <span className="sr-only">Video link</span>
            <input
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste a video link here"
              className="h-12 w-full min-w-0 bg-transparent outline-none placeholder:text-zinc-400"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-zinc-900 px-6 font-semibold text-white hover:bg-zinc-700 disabled:opacity-70 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {busy ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden /> Loading video…
              </>
            ) : (
              "Use this video"
            )}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
