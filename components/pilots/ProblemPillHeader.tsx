'use client';

import { useRef } from 'react';
import { Moon, Sun } from 'lucide-react';
import PilotPillNav from '@/components/pilots/PilotPillNav';
import { useThemeShift } from '@/components/pilots/useThemeShift';
import { useSharedTheme } from '@/components/pilots/useSharedTheme';

/* Pill header for walkthrough pages (/problems/[slug]): the same shared
   black pill as the default pages, in a thin .a1-root host so the pill
   CSS (scoped under .a1-root in arclight.css) applies without restyling
   the pp1 walkthrough content below. The host is transparent and only
   carries the sticky pill shell plus the floating theme toggle. Theme
   state comes from useSharedTheme (the html class next-themes sets), so
   the pill shades, toggle icon and walkthrough panel always settle to
   the same light/dark on toggle, navigation and reload. */

export default function ProblemPillHeader() {
  const rootRef = useRef<HTMLDivElement>(null);
  const { dark, ready, toggleTheme } = useSharedTheme();

  useThemeShift(rootRef, ready ? dark : undefined);

  return (
    <div
      ref={rootRef}
      className="a1-root intcp-problem-pill-host"
      data-theme={dark ? 'dark' : 'light'}
    >
      <PilotPillNav currentHref="/problems" />
      <div className="a1-tools">
        <button
          type="button"
          className="a1-tool-btn"
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-pressed={dark}
          onClick={toggleTheme}
        >
          {dark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
