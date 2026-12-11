"use client";

import { useRef, type PointerEvent } from "react";

import { dragCrop, type Crop, type DragMode } from "@/lib/gif/crop";

type Props = {
  videoW: number;
  videoH: number;
  crop: Crop;
  aspect: number | null;
  onChange: (crop: Crop) => void;
};

const CORNERS: { mode: Exclude<DragMode, "move">; className: string }[] = [
  { mode: "nw", className: "-left-2 -top-2 cursor-nwse-resize" },
  { mode: "ne", className: "-right-2 -top-2 cursor-nesw-resize" },
  { mode: "sw", className: "-bottom-2 -left-2 cursor-nesw-resize" },
  { mode: "se", className: "-bottom-2 -right-2 cursor-nwse-resize" },
];

/** Draggable, resizable crop rectangle drawn over the video. Works with mouse and touch. */
export default function CropBox({ videoW, videoH, crop, aspect, onChange }: Props) {
  const layer = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: DragMode; x: number; y: number; start: Crop; scale: number } | null>(null);

  function begin(e: PointerEvent<HTMLElement>) {
    const mode = e.currentTarget.dataset.mode as DragMode;
    e.preventDefault();
    e.stopPropagation();
    const width = layer.current?.getBoundingClientRect().width || videoW;
    drag.current = { mode, x: e.clientX, y: e.clientY, start: crop, scale: width / videoW };
    layer.current?.setPointerCapture(e.pointerId);
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.x) / d.scale;
    const dy = (e.clientY - d.y) / d.scale;
    onChange(dragCrop(d.start, d.mode, dx, dy, aspect, videoW, videoH));
  }

  function end(e: PointerEvent<HTMLDivElement>) {
    drag.current = null;
    if (layer.current?.hasPointerCapture(e.pointerId)) layer.current.releasePointerCapture(e.pointerId);
  }

  const pct = (n: number, of: number) => `${(n / of) * 100}%`;

  return (
    <div
      ref={layer}
      className="absolute inset-0 touch-none select-none overflow-hidden"
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div
        role="presentation"
        data-mode="move"
        onPointerDown={begin}
        className="absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]"
        style={{
          left: pct(crop.x, videoW),
          top: pct(crop.y, videoH),
          width: pct(crop.w, videoW),
          height: pct(crop.h, videoH),
        }}
      >
        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} className="border border-white/20" />
          ))}
        </div>
        {CORNERS.map(({ mode, className }) => (
          <span
            key={mode}
            data-mode={mode}
            onPointerDown={begin}
            className={`absolute size-5 rounded-full border-2 border-white bg-fuchsia-600 shadow ${className}`}
          />
        ))}
      </div>
    </div>
  );
}
