'use client';

/* HomeSearch — homepage search with a Fold Send submit (own code).
   No dropdown menu and no live-results panel: the pill is always
   visible, you type a term, and the paper-plane submit button folds
   its wings flat and takes off (soft transform/opacity morph), then
   we redirect to /problems?q=<term> (the param /problems already
   reads). A plain GET form is the no-JS path, so search works even
   before hydration. Cmd/Ctrl+K focuses the hero instance input.
   Under prefers-reduced-motion there is no fold/flight at all: the
   submit navigates immediately.

   Morph phases (data-fold-state on the form, classes in
   HomeJourney.module.css):
   - folding (~470ms): plane wings flatten (scaleY + slight turn),
     label crossfades to "Searching…"
   - flying (~300ms): the folded plane lifts off up-right and fades,
     then navigation happens.
   Total ~770ms so it reads as one soft gesture, not a wait. */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import journey from './HomeJourney.module.css';

export interface HomeSearchProblem {
  slug: string;
  title: string;
  number: number;
  difficulty: string;
  tags: string[];
}

interface HomeSearchProps {
  problems: HomeSearchProblem[];
  tone?: 'light' | 'dark';
  shortcut?: boolean;
}

type FoldPhase = 'idle' | 'folding' | 'flying';

const SEARCH_ICON = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="block flex-none">
    <path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);

/* Paper plane made of two wing strokes; the fold flattens the whole
   glyph (wings folding together) before takeoff. Decorative only —
   the button's aria-label carries the action. */
const PLANE_ICON = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block flex-none">
    <path d="M22 2 11 13" />
    <path d="M22 2 15 22l-4-9-9-4Z" />
  </svg>
);

export default function HomeSearch({ problems, tone = 'light', shortcut = false }: HomeSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [phase, setPhase] = useState<FoldPhase>('idle');

  const inputRef = useRef<HTMLInputElement>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  // Cmd/Ctrl+K focuses the hero search (cmdk pattern).
  useEffect(() => {
    if (!shortcut) return;
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [shortcut]);

  function destinationFor(term: string): string {
    const trimmed = term.trim().slice(0, 100);
    return trimmed ? `/problems?q=${encodeURIComponent(trimmed)}` : '/problems';
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase !== 'idle') return;
    const dest = destinationFor(query);

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      router.push(dest);
      return;
    }

    setPhase('folding');
    timersRef.current.push(
      window.setTimeout(() => {
        setPhase('flying');
        timersRef.current.push(
          window.setTimeout(() => {
            router.push(dest);
          }, 300),
        );
      }, 470),
    );
  }

  const busy = phase !== 'idle';

  return (
    <form
      role="search"
      action="/problems"
      method="get"
      onSubmit={handleSubmit}
      data-fold-state={phase}
      className={`${journey.searchForm} ${tone === 'dark' ? journey.searchFormDark : journey.searchFormLight}`}
    >
      <label className="sr-only" htmlFor={shortcut ? 'home-search-hero' : undefined}>
        Search walkthroughs
      </label>
      <span aria-hidden="true" className={journey.searchTriggerIcon}>
        {SEARCH_ICON}
      </span>
      <input
        ref={inputRef}
        id={shortcut ? 'home-search-hero' : undefined}
        type="search"
        name="q"
        aria-label={`Search ${problems.length} walkthroughs by name, pattern, tag or number`}
        className={journey.searchInput}
        placeholder="Search problems…"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && query) {
            event.preventDefault();
            setQuery('');
          }
        }}
      />
      {shortcut && (
        <span aria-hidden="true" className={`${journey.searchKbd} ${journey.searchKbdShortcut}`}>
          ⌘K
        </span>
      )}
      <button
        type="submit"
        disabled={busy}
        aria-label={busy ? 'Searching problems…' : 'Search problems'}
        className={journey.foldSendBtn}
      >
        <span className={journey.foldSendLabel}>{busy ? 'Searching…' : 'Search'}</span>
        <span aria-hidden="true" className={journey.foldPlane}>
          {PLANE_ICON}
        </span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {busy ? 'Searching problems…' : ''}
      </span>
    </form>
  );
}
