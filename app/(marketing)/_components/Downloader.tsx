"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowDownToLine,
  ClipboardPaste,
  Loader2,
  Link2,
  X,
} from "lucide-react";

import {
  downloadHref,
  fetchVideo,
  getTicket,
  OFFLINE_MESSAGE,
  type FetchedVideo,
} from "@/lib/download/client";
import { isTicketFresh } from "@/lib/download/freshness";
import { resolveVideo, type ResolvedVideo } from "@/lib/download/resolve";
import { formatDuration } from "@/lib/format";
import {
  detectPlatform,
  PLATFORM_LABELS,
  type Platform,
} from "@/lib/platform/detect";

/** Facebook, Instagram and X resolve on Vercel; YouTube needs the media worker (not hosted yet). */
type Ready =
  | { source: "direct"; video: ResolvedVideo; selected: number }
  | { source: "worker"; video: FetchedVideo; selected: number };

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | ({ kind: "ready" } & Ready)
  | { kind: "error"; message: string };

const PLATFORMS = Object.keys(PLATFORM_LABELS) as Platform[];
const YOUTUBE_SOON =
  "YouTube downloads are coming soon. Try a Facebook, Instagram or X link.";

export default function Downloader() {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [started, setStarted] = useState(false);
  const detected = detectPlatform(url);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (state.kind === "loading") return;

    if (!detected) {
      setState({
        kind: "error",
        message: url.trim()
          ? "This link isn't supported. Try Facebook, Instagram or X."
          : "Paste a video link first.",
      });
      return;
    }

    setState({ kind: "loading" });
    setStarted(false);
    try {
      if (detected === "youtube") {
        const video = await fetchVideo(url);
        if (video.qualities.length === 0)
          throw new Error("No downloadable video was found at this link.");
        setState({ kind: "ready", source: "worker", video, selected: 0 });
      } else {
        const video = await resolveVideo(url);
        setState({ kind: "ready", source: "direct", video, selected: 0 });
      }
    } catch (error) {
      const message = (error as Error).message;
      setState({
        kind: "error",
        message:
          detected === "youtube" && message === OFFLINE_MESSAGE
            ? YOUTUBE_SOON
            : message,
      });
    }
  }

  async function paste() {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) {
        setUrl(text);
        setState({ kind: "idle" });
      }
    } catch {
      // Clipboard permission denied: the user can still paste manually.
    }
  }

  const labels =
    state.kind !== "ready"
      ? []
      : state.source === "direct"
        ? state.video.formats.map((f) => f.label)
        : state.video.qualities.map((q) => `${q}p`);

  return (
    <div className="mx-auto w-full max-w-2xl text-left">
      <div className="glow-ring rounded-2xl">
        <form
          onSubmit={submit}
          className="flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl shadow-zinc-900/5 sm:flex-row dark:bg-[#15131b] dark:shadow-black/30"
        >
          <label className="flex min-w-0 flex-1 items-center gap-3 px-3">
            <Link2 className="size-5 shrink-0 text-zinc-400" aria-hidden />
            <span className="sr-only">Video link</span>
            <input
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (state.kind !== "loading") setState({ kind: "idle" });
              }}
              placeholder="Paste a video link here"
              className="h-12 w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-zinc-400"
            />
            {url ? (
              <button
                type="button"
                onClick={() => {
                  setUrl("");
                  setState({ kind: "idle" });
                }}
                aria-label="Clear link"
                className="grid size-8 shrink-0 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-900/5 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="size-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={paste}
                className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-zinc-500 hover:bg-zinc-900/5 hover:text-zinc-800 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <ClipboardPaste className="size-4" aria-hidden /> Paste
              </button>
            )}
          </label>
          <button
            type="submit"
            disabled={state.kind === "loading"}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 px-7 text-[15px] font-semibold text-white shadow-lg shadow-fuchsia-600/25 transition-[filter,opacity] hover:brightness-110 disabled:opacity-70"
          >
            {state.kind === "loading" ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />{" "}
                Fetching…
              </>
            ) : (
              "Download"
            )}
          </button>
        </form>
      </div>

      <ul
        className="mt-4 flex flex-wrap justify-center gap-2"
        aria-label="Supported platforms"
      >
        {PLATFORMS.map((p) => (
          <li
            key={p}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              detected === p
                ? "border-fuchsia-400 bg-fuchsia-100 text-fuchsia-800 dark:border-fuchsia-500/50 dark:bg-fuchsia-500/15 dark:text-fuchsia-300"
                : "border-zinc-900/10 text-zinc-500 dark:border-white/10"
            }`}
          >
            {PLATFORM_LABELS[p]}
            {p === "youtube" && <span className="ml-1 opacity-60">· soon</span>}
          </li>
        ))}
      </ul>

      <div aria-live="polite">
        {state.kind === "error" && (
          <p className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            {state.message}
          </p>
        )}

        {state.kind === "ready" && (
          <div className="rise-in mt-6 flex flex-col gap-4 rounded-2xl border border-zinc-900/10 bg-white p-4 sm:flex-row dark:border-white/10 dark:bg-white/[0.04]">
            {state.video.thumbnail && (
              // eslint-disable-next-line @next/next/no-img-element -- remote thumbnails from many hosts; next/image would need a proxy
              <img
                src={state.video.thumbnail}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => (e.currentTarget.style.display = "none")}
                className="aspect-video w-full shrink-0 rounded-xl bg-zinc-200 object-cover sm:w-48 dark:bg-white/5"
              />
            )}
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="line-clamp-2 font-semibold leading-snug">
                {state.video.title}
              </p>
              {state.video.duration ? (
                <p className="mt-1 text-sm text-zinc-500">
                  {formatDuration(state.video.duration)}
                </p>
              ) : null}

              {labels.length > 1 && (
                <div
                  className="mt-3 flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label="Quality"
                >
                  {labels.map((label, i) => (
                    <button
                      key={label}
                      type="button"
                      role="radio"
                      aria-checked={state.selected === i}
                      onClick={() => {
                        setStarted(false);
                        setState({ ...state, selected: i });
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                        state.selected === i
                          ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
                          : "border-zinc-900/10 hover:border-zinc-900/30 dark:border-white/10 dark:hover:border-white/30"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              {state.source === "direct" ? (
                <>
                  <a
                    href={state.video.formats[state.selected].url}
                    download
                    target="_blank"
                    rel="noreferrer noopener nofollow"
                    onClick={() => setStarted(true)}
                    className={downloadButton}
                  >
                    <ArrowDownToLine className="size-4" aria-hidden /> Download
                    MP4
                    {labels.length > 1 ? ` · ${labels[state.selected]}` : ""}
                  </a>
                  {started && (
                    <p className="mt-2 text-xs leading-5 text-zinc-500">
                      If the video opens in a new tab instead of saving: on a
                      phone, tap ⋮ or the share icon → Download. On a computer,
                      right-click the video → Save video as.
                    </p>
                  )}
                </>
              ) : (
                <WorkerDownload
                  video={state.video}
                  height={state.video.qualities[state.selected]}
                  onTicket={(ticket) =>
                    setState({ ...state, video: { ...state.video, ticket } })
                  }
                  onError={(message) => setState({ kind: "error", message })}
                  onStart={() => setStarted(true)}
                  started={started}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const downloadButton =
  "mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 sm:self-start dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200";

function WorkerDownload({
  video,
  height,
  onTicket,
  onError,
  onStart,
  started,
}: {
  video: FetchedVideo;
  height: number;
  onTicket: (ticket: FetchedVideo["ticket"]) => void;
  onError: (message: string) => void;
  onStart: () => void;
  started: boolean;
}) {
  return (
    <>
      <a
        href={downloadHref(video.ticket, height)}
        download
        rel="nofollow"
        onClick={async (e) => {
          onStart();
          if (isTicketFresh(video.ticket.token)) return;
          // The page sat open too long: get a fresh link instead of hitting an expired one.
          e.preventDefault();
          try {
            const ticket = await getTicket(video.ticket.url);
            onTicket(ticket);
            window.location.href = downloadHref(ticket, height);
          } catch (error) {
            onError((error as Error).message);
          }
        }}
        className={downloadButton}
      >
        <ArrowDownToLine className="size-4" aria-hidden /> Download MP4 ·{" "}
        {height}p
      </a>
      {started && (
        <p className="mt-2 text-xs text-zinc-500">
          Preparing your file — the download starts in a few seconds. Bigger
          videos take longer.
        </p>
      )}
    </>
  );
}
