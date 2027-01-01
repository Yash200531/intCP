'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import PlaygroundExpired419 from '@/components/playground/PlaygroundExpired419';
import {
  PLAYGROUND_ENTER_PATH,
  PLAYGROUND_ENTRY_PATH,
  PLAYGROUND_TAB_MARKER_KEY,
} from '@/lib/playground-entry-path';

/**
 * Per-tab navigation-context gate for /playground (client side).
 * Server already proved session + signed entry pass; that lock is
 * unchanged. This adds the tightening: a pass already in the
 * browser must not open typed/bookmarked/new-tab direct hits.
 * Allowed here: arrival from the enter hop or entry endpoint, or
 * same-tab reload/back-forward with this tab's session marker.
 * Browser signals are never an auth substitute — without the
 * session-bound pass the server still returns 419.
 * Limits: a browser-restored tab counts as direct (re-enter via
 * /yours once); no-JS keeps the checking snapshot hidden.
 */

type GateState = 'checking' | 'allowed' | 'denied';

function pathOf(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return '';
  }
}

function readMarker(): boolean {
  try {
    return window.sessionStorage.getItem(PLAYGROUND_TAB_MARKER_KEY) === '1';
  } catch {
    return false;
  }
}

function writeMarker(): void {
  try {
    window.sessionStorage.setItem(PLAYGROUND_TAB_MARKER_KEY, '1');
  } catch {
    // Storage refused (private mode): enter-hop referrer still admits.
  }
}

function fromEnterHop(): boolean {
  const nav = performance.getEntriesByType('navigation')[0] as
    | PerformanceNavigationTiming
    | undefined;
  const navPath = nav ? pathOf(nav.name) : '';
  const referrerPath = document.referrer ? pathOf(document.referrer) : '';
  return (
    referrerPath === PLAYGROUND_ENTER_PATH ||
    referrerPath === PLAYGROUND_ENTRY_PATH ||
    navPath === PLAYGROUND_ENTER_PATH
  );
}

function computeGate(): GateState {
  if (fromEnterHop()) return 'allowed';
  const nav = performance.getEntriesByType('navigation')[0] as
    | PerformanceNavigationTiming
    | undefined;
  const navType = nav?.type ?? 'navigate';
  if (readMarker() && (navType === 'reload' || navType === 'back_forward')) {
    return 'allowed';
  }
  return 'denied';
}

const emptySubscribe = () => () => {};
const serverSnapshot = (): GateState => 'checking';

export default function PlaygroundTabGate({ children }: { children: ReactNode }) {
  const gate = useSyncExternalStore(emptySubscribe, computeGate, serverSnapshot);

  // Persist "entered in this tab" for later same-tab reloads.
  useEffect(() => {
    if (fromEnterHop()) writeMarker();
  }, []);

  if (gate === 'checking') return null;
  if (gate === 'denied') return <PlaygroundExpired419 />;
  return <>{children}</>;
}
