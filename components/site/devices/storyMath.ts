/** Scroll-story timing shared by the DOM captions and the 3D stage (no three.js import here). */

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Each chapter owns one unit of story progress; `off` = progress - chapter index runs -0.5..0.5.
 *   -0.50 .. -HOLD   the exploded kit rises into frame
 *   -HOLD .. 0.10    parts fly in and lock together (assembly), captions reveal step by step
 *    0.08 .. 0.34    the green inspection seam runs down the finished device
 *    HOLD .. 0.50    the device lifts out before the next kit rises in (never two on stage)
 */
export const HOLD = 0.36;

/** 0 = fully exploded, 1 = assembled */
export const assemblyAt = (off: number) => smooth(-0.4, 0.1, off);

/** Inspection seam progress (0..1), after assembly */
export const fixAt = (off: number) => smooth(0.08, 0.34, off);

/** Vertical travel in "frames": -1 just below the frame, 0 centred (hold), 1 just above. */
export function travelAt(off: number) {
  if (off < -HOLD) return (off + HOLD) / (0.5 - HOLD);
  if (off > HOLD) return (off - HOLD) / (0.5 - HOLD);
  return 0;
}

/** Giant word / caption visibility: full during the hold, gone at the hand-over midpoint */
export const panelOpacity = (off: number) => clamp01(1 - (Math.abs(off) - HOLD) / (0.5 - HOLD));

/**
 * Caption steps reveal with the assembly (title first, then body, facts, tools), so the scroll
 * spent building the device is also spent reading. Returns 0..1 for step `j` of `steps`.
 */
export function captionStep(off: number, j: number, steps: number) {
  const r = clamp01((off + 0.46) / 0.5); // 0 as the kit arrives, 1 as it locks together
  const start = (j / Math.max(steps, 1)) * 0.75;
  return smooth(start, start + 0.25, r) * panelOpacity(off);
}
