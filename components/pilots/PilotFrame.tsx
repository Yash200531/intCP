'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';
import PilotPillNav from '@/components/pilots/PilotPillNav';
import PilotHoloBackdrop from '@/components/pilots/PilotHoloBackdrop';
import { useThemeShift } from '@/components/pilots/useThemeShift';

/* Shared shell for screens outside the default pages that carry the
   new-UI chrome (error screens, auth pages): the exact default black
   pill is the only header, plus the defaults' floating theme toggle.
   The theme follows the dark class next-themes sets on the html
   element (observed live), because resolvedTheme alone stayed light
   inside the framework-rendered error tree even with a stored dark
   theme, which left the a1 wrapper white over dark content. The
   toggle writes through next-themes and mirrors the class/storage
   directly, so it stays correct whichever tree the screen mounts in.
   Colour crossfade rides the shared useThemeShift (300ms). */

export default function PilotFrame({
  className,
  backdrop = false,
  children,
}: {
  className?: string;
  backdrop?: boolean;
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { resolvedTheme, setTheme } = useTheme();
  // Initialize from the html class the theme script already set, so a
  // stored-dark visit paints dark on the first client render instead
  // of crossfading up from light on load (the observer below still
  // follows later toggles).
  const [dark, setDark] = useState(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark'),
  );

  useEffect(() => {
    const sync = () =>
      setDark(
        document.documentElement.classList.contains('dark') ||
          resolvedTheme === 'dark',
      );
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, [resolvedTheme]);

  useThemeShift(rootRef, dark);

  function toggleTheme() {
    const next = !dark;
    setTheme(next ? 'dark' : 'light');
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      /* storage unavailable: the class sync below still applies */
    }
    document.documentElement.classList.toggle('dark', next);
    document.documentElement.classList.toggle('light', !next);
  }

  return (
    <div
      ref={rootRef}
      className={['a1-root', className].filter(Boolean).join(' ')}
      data-theme={dark ? 'dark' : 'light'}
    >
      <PilotPillNav />
      {backdrop ? (
        <div aria-hidden="true" className="intcp-frame-backdrop">
          <PilotHoloBackdrop dark={dark} accent="ember" variation={3} soft />
        </div>
      ) : null}
      <div className="intcp-frame-content">{children}</div>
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
