'use client';

/* Smooth dark <-> white shift for the pilot pages: when the pilot's
   theme value changes, the root briefly carries .a1-theme-shifting,
   under which app/test1/arclight.css crossfades colour properties
   (background-color, color, border-color, fill/stroke) over 300ms
   instead of snapping. The initial value is only recorded (no
   transition on page load, so no load flash), `undefined` means the
   theme has not resolved yet (next-themes on /yours1) and is skipped
   the same way, and prefers-reduced-motion disables the transition
   in CSS. Colour properties only — no transform/layout/opacity
   animation, so ScrollStack, Manim playback and hover motion are
   untouched once the class is removed after 340ms. */

import { useEffect, useRef, type RefObject } from 'react';

export function useThemeShift(
  rootRef: RefObject<HTMLDivElement | null>,
  dark: boolean | undefined,
  enabled = true,
) {
  const baselineRef = useRef<boolean | null>(null);

  useEffect(() => {
    if (dark === undefined) return;
    if (baselineRef.current === null) {
      baselineRef.current = dark;
      return;
    }
    if (baselineRef.current === dark) return;
    baselineRef.current = dark;
    if (!enabled) return;
    const el = rootRef.current;
    if (!el) return;
    el.classList.add('a1-theme-shifting');
    const timer = window.setTimeout(() => {
      el.classList.remove('a1-theme-shifting');
    }, 340);
    return () => window.clearTimeout(timer);
  }, [dark, enabled, rootRef]);
}
