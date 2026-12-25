'use client';

import type { ReactNode } from 'react';

// Template remounts on every navigation (unlike the layout), so this
// wrapper replays a short, gentle enter animation per page change.
// The animation uses `backwards` fill only (see .page-enter in
// globals.css): after it ends the wrapper has no transform/opacity
// left behind, so sticky/fixed descendants and Manim fullscreen are
// unaffected. Reduced-motion users get no enter motion via the
// global prefers-reduced-motion rules.
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
