export type Crop = { x: number; y: number; w: number; h: number };

const MIN = 16;
const even = (n: number) => Math.floor(n / 2) * 2;
const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

/** Keeps the crop inside the video, at least 16×16, with even numbers (encoders need them). */
export function clampCrop(crop: Crop, videoW: number, videoH: number): Crop {
  const maxW = even(videoW);
  const maxH = even(videoH);
  const w = clamp(even(crop.w), MIN, maxW);
  const h = clamp(even(crop.h), MIN, maxH);
  return {
    x: clamp(even(crop.x), 0, maxW - w),
    y: clamp(even(crop.y), 0, maxH - h),
    w,
    h,
  };
}

/** Largest box of the given aspect (w/h) that fits inside `crop`, keeping its center. */
export function applyAspect(crop: Crop, aspect: number | null, videoW: number, videoH: number): Crop {
  if (aspect == null) return crop;
  const fitsHeight = crop.w / crop.h > aspect;
  const h = fitsHeight ? crop.h : crop.w / aspect;
  const w = fitsHeight ? crop.h * aspect : crop.w;
  const cx = crop.x + crop.w / 2;
  const cy = crop.y + crop.h / 2;
  return clampCrop({ x: cx - w / 2, y: cy - h / 2, w, h }, videoW, videoH);
}

export type DragMode = "move" | "nw" | "ne" | "sw" | "se";

/** New crop after dragging the box (`move`) or a corner by (dx, dy) source pixels. */
export function dragCrop(
  start: Crop,
  mode: DragMode,
  dx: number,
  dy: number,
  aspect: number | null,
  videoW: number,
  videoH: number
): Crop {
  if (mode === "move") {
    return clampCrop({ ...start, x: start.x + dx, y: start.y + dy }, videoW, videoH);
  }

  const west = mode === "nw" || mode === "sw";
  const north = mode === "nw" || mode === "ne";
  // The corner opposite the handle stays where it is.
  const anchorX = west ? start.x + start.w : start.x;
  const anchorY = north ? start.y + start.h : start.y;
  const roomW = west ? anchorX : videoW - anchorX;
  const roomH = north ? anchorY : videoH - anchorY;

  let w = clamp(start.w + (west ? -dx : dx), MIN, roomW);
  let h = clamp(start.h + (north ? -dy : dy), MIN, roomH);
  if (aspect != null) {
    w = Math.max(MIN, Math.min(w, roomW, roomH * aspect));
    h = w / aspect;
  }

  return clampCrop(
    { x: west ? anchorX - w : anchorX, y: north ? anchorY - h : anchorY, w, h },
    videoW,
    videoH
  );
}
