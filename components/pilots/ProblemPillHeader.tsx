'use client';

import { useRef } from 'react';
import { Moon, Sun } from 'lucide-react';
import PilotPillNav from '@/components/pilots/PilotPillNav';
import { useThemeShift } from '@/components/pilots/useThemeShift';
import { useSharedTheme } from '@/components/pilots/useSharedTheme';

/* Pill header for walkthrough pages (/problems/[slug]): the same shared
   black pill as the default pages. Its .a1-root host is stretched over
   the whole page wrapper (see .intcp-problem-pill-page and
   .intcp-problem-pill-host in arclight.css) so the sticky pill shell
   sticks for the full page height with its 12px floating gap, like the
   defaults whose .a1-root wraps all content — a thin in-flow host
   confined the sticky shell to 52px and the pill scrolled away. The
   host is transparent and click-through (pointer-events:none) and only
   carries the sticky pill shell plus the floating theme toggle, so the
   pill CSS applies without restyling the pp1 walkthrough content,
   which stays outside the .a1-root. Theme state comes from
   useSharedTheme (the html class next-themes sets), so the pill
   shades, toggle icon and walkthrough panel always settle to the same
   light/dark on toggle, navigation and reload. */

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
