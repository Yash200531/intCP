'use client';

import { useSyncExternalStore } from 'react';

/**
 * Frontend-only session stub for the login/profile step.
 *
 * There is no backend yet: no cookie, no storage, no network call and no
 * persisted session of any kind. The hook resolves to `unauthenticated`
 * after mount so the site renders its honest logged-out state and the
 * /profile guard can redirect guests to /login?next=/profile.
 *
 * When the backend phase is approved, this hook is the single seam to
 * replace with the real session read. The authenticated branch (and the
 * logged-in header/profile layouts built on it) is verified only through
 * a temporary local preview that never ships.
 */
export interface StubUser {
  name: string;
  username: string;
  email: string;
}

export type StubSession =
  | { status: 'loading'; user: null }
  | { status: 'unauthenticated'; user: null }
  | { status: 'authenticated'; user: StubUser };

function subscribe(onStoreChange: () => void): () => void {
  const id = setTimeout(onStoreChange, 0);
  return () => clearTimeout(id);
}

function getSnapshot(): boolean {
  return true;
}

function getServerSnapshot(): boolean {
  return false;
}

export function useStubSession(): StubSession {
  const mounted = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (!mounted) {
    return { status: 'loading', user: null };
  }

  return { status: 'unauthenticated', user: null };
}
