'use client';

import { useEffect, useRef } from 'react';
import {
  PLAYGROUND_DESTINATION,
  PLAYGROUND_TAB_MARKER_KEY,
} from '@/lib/playground-entry-path';

/**
 * Enter hop for /playground: marks THIS tab (sessionStorage is
 * per-tab), then full-replaces to /playground so the landing
 * document's referrer is /playground/enter — the signal
 * PlaygroundTabGate admits. Reached only with a fresh signed nav
 * pass (checked server-side in app/playground/enter/page.tsx).
 */
export default function PlaygroundEnter() {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    try {
      window.sessionStorage.setItem(PLAYGROUND_TAB_MARKER_KEY, '1');
    } catch {
      // Referrer chain still admits the landing load.
    }
    window.location.replace(PLAYGROUND_DESTINATION);
  }, []);

  return (
    <main className="mx-auto max-w-container px-6 py-24">
      <p className="text-sm text-ink-muted-80">Opening playground…</p>
    </main>
  );
}
