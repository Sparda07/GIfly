"use client";

import { MAX_CLIP_SECONDS } from "@/lib/gif/args";
import { clampTrim, type Trim } from "@/lib/gif/trim";

type Props = {
  duration: number;
  trim: Trim;
  currentTime: number;
  onChange: (trim: Trim) => void;
};

const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

export default function TrimControls({ duration, trim, currentTime, onChange }: Props) {
  const set = (next: Trim, changed: "start" | "end") => onChange(clampTrim(next, duration, changed));
  const left = (trim.start / duration) * 100;
  const width = ((trim.end - trim.start) / duration) * 100;

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold">Trim</h3>
        <p className="text-xs text-zinc-500">
          {fmt(trim.start)} – {fmt(trim.end)} ·{" "}
          <span className="font-semibold text-zinc-800 dark:text-zinc-200">{(trim.end - trim.start).toFixed(1)}s</span>{" "}
          (max {MAX_CLIP_SECONDS}s)
        </p>
      </div>

      <div className="relative mt-3 h-2 rounded-full bg-zinc-900/10 dark:bg-white/10">
        <div
          className="absolute h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500"
          style={{ left: `${left}%`, width: `${width}%` }}
        />
        <div
          className="absolute -top-1 h-4 w-0.5 bg-zinc-900 dark:bg-white"
          style={{ left: `${(currentTime / duration) * 100}%` }}
          aria-hidden
        />
      </div>

      {(["start", "end"] as const).map((key) => (
        <label key={key} className="mt-4 flex items-center gap-3 text-sm">
          <span className="w-10 shrink-0 capitalize text-zinc-500">{key}</span>
          <input
            type="range"
            min={0}
            max={duration}
            step={0.1}
            value={trim[key]}
            onChange={(e) => set({ ...trim, [key]: Number(e.target.value) }, key)}
            className="h-2 flex-1 accent-fuchsia-600"
          />
          <button
            type="button"
            onClick={() => set({ ...trim, [key]: Math.round(currentTime * 10) / 10 }, key)}
            className="shrink-0 rounded-lg border border-zinc-900/10 px-2.5 py-1 text-xs font-medium hover:bg-zinc-900/5 dark:border-white/10 dark:hover:bg-white/10"
          >
            Set to {fmt(currentTime)}
          </button>
        </label>
      ))}
    </div>
  );
}
