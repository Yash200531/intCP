/**
 * Shared helpers for the client-side Manim recreations in this folder.
 * Every scene is a pure function of time: given `t` (seconds) it draws
 * what the original ManimCE scene in manim/ showed at that moment.
 * `seg` turns a [start, end] window into smooth 0..1 progress.
 */
export const SERIF = "Georgia, 'Times New Roman', serif";

export const C = {
  white: '#ffffff',
  grey: '#bdbdbd',
  yellow: '#f7e94a',
  green: '#8fe388',
  blue: '#7cc4ff',
  red: '#ff7a7a',
  water: '#6fb7d6',
} as const;

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Smoothstep progress of t through [start, end]. */
export function seg(t: number, start: number, end: number): number {
  if (end <= start) return t >= end ? 1 : 0;
  const p = clamp01((t - start) / (end - start));
  return p * p * (3 - 2 * p);
}

/** 0 -> 1 -> 0 pulse across [start, end], for Indicate-style highlights. */
export function pulse(t: number, start: number, end: number): number {
  if (t < start || t > end || end <= start) return 0;
  return Math.sin(Math.PI * clamp01((t - start) / (end - start)));
}

export function lerp(a: number, b: number, p: number): number {
  return a + (b - a) * p;
}

/** Fade-in progress beginning at `start`. */
export function fadeIn(t: number, start: number, dur = 0.5): number {
  return seg(t, start, start + dur);
}
