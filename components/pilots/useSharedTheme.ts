'use client';

/* Shared dark/light state for every .a1-root surface (promoted default
   pages, /yours, error/auth PilotFrame, and the walkthrough pill header).
   next-themes remains the single source of truth: it sets the `dark`
   class on <html> before hydration from localStorage/system preference.
   This hook observes that class (rather than trusting resolvedTheme
   alone, which stayed light inside framework-rendered error trees), so
   data-theme, the floating toggle, Holo backdrops and pill colours all
   settle to the same theme next-themes applied. Toggling writes through
   next-themes and mirrors class/storage directly, keeping the toggle
   correct in every tree and across reload/navigation/other tabs.
   `ready` is false until the first layout-effect sync so useThemeShift
   records the initial theme without firing a load transition. */

import { useCallback, useLayoutEffect, useState } from 'react';
import { useTheme } from 'next-themes';

export function useSharedTheme() {
  const { resolvedTheme, setTheme } = useTheme();
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const syncFromClass = () => {
      setDark(document.documentElement.classList.contains('dark'));
      setReady(true);
    };
    const syncFromStorage = (event: StorageEvent) => {
      if (event.key !== 'theme') return;
      if (event.newValue === 'dark') {
        setDark(true);
        setReady(true);
      } else if (event.newValue === 'light') {
        setDark(false);
        setReady(true);
      } else {
        syncFromClass();
      }
    };

    syncFromClass();
    const observer = new MutationObserver(syncFromClass);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    window.addEventListener('storage', syncFromStorage);
    return () => {
      observer.disconnect();
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const next = !document.documentElement.classList.contains('dark');
    setTheme(next ? 'dark' : 'light');
    try {
      window.localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      /* Storage unavailable: the class sync below still applies. */
    }
    document.documentElement.classList.toggle('dark', next);
    document.documentElement.classList.toggle('light', !next);
  }, [setTheme]);

  return { dark, ready, resolvedTheme, toggleTheme };
}
