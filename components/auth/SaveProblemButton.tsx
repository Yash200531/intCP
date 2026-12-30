'use client';

import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useSession } from './useSession';

interface SaveProblemButtonProps {
  slug: string;
  title: string;
}

/**
 * Save / Saved toggle on a walkthrough header (signed-in users only —
 * guests see nothing, matching the menu where Yours only appears after
 * login). The initial state comes from GET /api/saved; toggling posts the
 * new state optimistically and rolls back unless the server confirms it.
 */
export default function SaveProblemButton({ slug, title }: SaveProblemButtonProps) {
  const session = useSession();
  const authenticated = session.status === 'authenticated';
  const [saved, setSaved] = useState(false);
  const [known, setKnown] = useState(false);
  const [pending, setPending] = useState(false);

  // Reset on sign-out during render (same pattern as Navigation's
  // pathname adjustment) so the effect below never setStates sync.
  const [prevAuthenticated, setPrevAuthenticated] = useState(authenticated);
  if (prevAuthenticated !== authenticated) {
    setPrevAuthenticated(authenticated);
    if (!authenticated) {
      setKnown(false);
      setSaved(false);
    }
  }

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    fetch('/api/saved', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { saved?: { slug: string }[] } | null) => {
        if (cancelled) return;
        const list = Array.isArray(data?.saved) ? data.saved : [];
        setSaved(list.some((entry) => entry.slug === slug));
        setKnown(true);
      })
      .catch(() => {
        if (!cancelled) {
          setSaved(false);
          setKnown(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authenticated, slug]);

  if (!authenticated) return null;

  const isSaved = saved;

  async function toggle() {
    if (!known || pending) return;
    const next = !saved;
    setPending(true);
    setSaved(next);
    try {
      const res = await fetch('/api/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ slug, saved: next }),
      });
      const data = (await res.json().catch(() => null)) as { saved?: unknown } | null;
      if (!res.ok || data?.saved !== next) {
        setSaved(!next);
      }
    } catch {
      setSaved(!next);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!known || pending}
      aria-pressed={isSaved}
      aria-label={isSaved ? `Remove ${title} from your saved problems` : `Save ${title}`}
      title={isSaved ? 'Saved — press to remove' : 'Save this walkthrough to Yours'}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60 ${
        isSaved
          ? 'border-primary bg-primary text-white hover:bg-primary-focus'
          : 'border-hairline bg-canvas-parchment text-ink-muted-80 hover:border-primary hover:text-primary'
      }`}
    >
      {isSaved ? (
        <BookmarkCheck size={18} aria-hidden="true" />
      ) : (
        <Bookmark size={18} aria-hidden="true" />
      )}
      {isSaved ? 'Saved' : 'Save'}
    </button>
  );
}
