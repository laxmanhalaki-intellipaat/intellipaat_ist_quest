/** Zoom rules shared by the image and PDF views. 1 = the whole page / image fits. */
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 5;
/** double tap on an image: 1 ↔ this */
export const DOUBLE_TAP_ZOOM = 2.5;
const STEPS = [1, 1.5, 2, 3, 4, 5];
/** a pinch rarely ends on an exact number */
const NEAR = 0.02;

/** What the zoom buttons call; images and PDFs both provide it. */
export type ZoomHandle = { zoomTo: (zoom: number) => void };

type Size = { width: number; height: number };

export function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(Math.max(value, min), max);
}

/** The next step up (1) or down (-1) from any zoom, e.g. one left by a pinch. */
export function stepZoom(zoom: number, direction: 1 | -1): number {
  return direction > 0
    ? STEPS.find(s => s > zoom + NEAR) ?? MAX_ZOOM
    : [...STEPS].reverse().find(s => s < zoom - NEAR) ?? MIN_ZOOM;
}

/** The largest size with this width / height ratio that fits in the box. */
export function fitInside(ratio: number, box: Size): Size {
  return box.width / box.height > ratio
    ? { width: box.height * ratio, height: box.height }
    : { width: box.width, height: box.width / ratio };
}

/**
 * The offset on one axis after zooming `from` → `to` so that the point under
 * the fingers stays there, without leaving a gap at the edges. `focal` values
 * are measured from the centre of the box.
 */
export function zoomOffset(p: {
  from: number;
  to: number;
  offset: number;
  startFocal: number;
  focal: number;
  content: number;
  box: number;
}): number {
  'worklet';
  const point = (p.startFocal - p.offset) / p.from;
  const limit = Math.max(0, (p.content * p.to - p.box) / 2);
  return clamp(p.focal - point * p.to, -limit, limit);
}
