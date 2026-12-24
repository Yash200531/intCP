'use client';

/* HomeSearch — in-place homepage search (v3).
   Clicking "Search problems" opens a dropdown right there (no page
   change): live filtering over the real walkthrough index, keyboard
   navigation with aria-activedescendant (WAI-ARIA APG combobox
   pattern — DOM focus stays in the input), Cmd/Ctrl+K toggle on the
   hero instance, Esc/outside-click/Tab close with focus returned to
   the trigger, and an honest role="status" empty state.
   The open animation is transform/opacity only and is removed under
   prefers-reduced-motion (HomeJourney.module.css). */

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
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

function scoreProblem(p: HomeSearchProblem, tokens: string[], raw: string): number | null {
  const title = p.title.toLowerCase();
  const slugWords = p.slug.replace(/-/g, ' ');
  const tags = p.tags.join(' ').toLowerCase();
  const num = String(p.number);
  let score = 0;
  for (const token of tokens) {
    if (title.startsWith(token)) score += 100;
    else if (title.includes(token)) score += 80;
    else if (/^\d+$/.test(token) && num.includes(token)) score += 90;
    else if (tags.includes(token)) score += 55;
    else if (slugWords.includes(token)) score += 40;
    else return null;
  }
  if (raw && title.startsWith(raw)) score += 25;
  return score;
}

const SEARCH_ICON = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="block flex-none">
    <path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);

export default function HomeSearch({ problems, tone = 'light', shortcut = false }: HomeSearchProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [flipUp, setFlipUp] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const listboxId = `home-search-list-${useId().replace(/[:]/g, '')}`;
  const trimmed = query.trim();
  const isSuggested = trimmed.length === 0;

  const results = useMemo<HomeSearchProblem[]>(() => {
    if (isSuggested) {
      return [...problems].sort((a, b) => a.number - b.number).slice(0, 6);
    }
    const raw = trimmed.toLowerCase();
    const tokens = raw.replace(/[-_/]+/g, ' ').split(/\s+/).filter(Boolean);
    return problems
      .map((p) => ({ p, score: scoreProblem(p, tokens, raw) }))
      .filter((entry): entry is { p: HomeSearchProblem; score: number } => entry.score !== null)
      .sort((a, b) => b.score - a.score || a.p.title.localeCompare(b.p.title))
      .slice(0, 8)
      .map((entry) => entry.p);
  }, [problems, trimmed, isSuggested]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open ]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    // Scroll only the results list (rect math) — scrollIntoView would
    // also try to scroll the page/panel, which at the page bottom
    // (finale instance) shoves the input row out of the panel.
    const list = listRef.current;
    const el = list.querySelector('[data-active="true"]');
    if (!el) return;
    const lr = list.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    list.scrollTop += er.top - lr.top - (list.clientHeight - er.height) / 2;
  }, [active, open, results]);

  function close(returnFocus = false) {
    setOpen(false);
    setQuery('');
    setActive(0);
    if (returnFocus) triggerRef.current?.focus();
  }

  // Open upward when there is not room below the trigger in the
  // viewport (both homepage instances sit low in their sections),
  // so the panel never drops off-screen.
  function openSearch() {
    const r = triggerRef.current?.getBoundingClientRect();
    if (r) setFlipUp(window.innerHeight - r.bottom < 470);
    setOpen(true);
  }

  function select(problem: HomeSearchProblem) {
    close();
    router.push(`/problems/${problem.slug}`);
  }

  function goAll(event: React.MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    close();
    router.push('/problems');
  }

  // Close on outside click while open.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        close();
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close(true);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // Cmd/Ctrl+K toggles the hero instance (cmdk pattern).
  useEffect(() => {
    if (!shortcut) return;
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (open) close(true);
        else openSearch();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [shortcut, open]);

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' && results.length > 0) {
      event.preventDefault();
      setActive((a) => (a + 1) % results.length);
    } else if (event.key === 'ArrowUp' && results.length > 0) {
      event.preventDefault();
      setActive((a) => (a - 1 + results.length) % results.length);
    } else if (event.key === 'Home' && results.length > 0) {
      event.preventDefault();
      setActive(0);
    } else if (event.key === 'End' && results.length > 0) {
      event.preventDefault();
      setActive(results.length - 1);
    } else if (event.key === 'Enter' && results[active]) {
      event.preventDefault();
      select(results[active]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    }
  }

  const activeId =
    open && results[active] ? `${listboxId}-opt-${results[active].slug}` : undefined;

  return (
    <div ref={wrapRef} className={journey.searchWrap}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={`Search ${problems.length} walkthroughs`}
        onClick={() => (open ? close(true) : openSearch())}
        className={`inline-flex w-full sm:w-auto items-center justify-center gap-3 rounded-pill px-[22px] py-[11px] text-[17px] font-normal no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${journey.btnSoft} ${tone === 'dark' ? journey.searchTriggerDark : journey.searchTriggerLight}`}
      >
        <span aria-hidden="true" className={journey.searchTriggerIcon}>{SEARCH_ICON}</span>
        <span className="flex-none whitespace-nowrap">Search problems</span>
        {shortcut && (
          <span aria-hidden="true" className={`${journey.searchKbd} ${journey.searchKbdShortcut}`}>
            ⌘K
          </span>
        )}
      </button>

      {open && (
        <div className={`${journey.searchPanel} ${flipUp ? journey.searchPanelUp : ''}`}>
          <div className={journey.searchInputRow}>
            <span className={`${journey.searchTriggerIcon} text-ink-muted-48`} aria-hidden="true">{SEARCH_ICON}</span>
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded={true}
              aria-controls={listboxId}
              aria-activedescendant={activeId}
              aria-autocomplete="list"
              aria-label="Search walkthroughs"
              className={journey.searchInput}
              placeholder="Search by name, pattern, tag or number…"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => { setQuery(event.target.value); setActive(0); }}
              onKeyDown={onInputKeyDown}
              onBlur={(event) => {
                if (!wrapRef.current?.contains(event.relatedTarget as Node)) close();
              }}
            />
            <span className={journey.searchKbd} aria-hidden="true">esc</span>
          </div>

          {results.length > 0 ? (
            <>
              <p className="px-4 pt-3 pb-1 font-mono text-[10px] tracking-[0.16em] uppercase text-ink-muted-48">
                {isSuggested
                  ? 'Suggested walkthroughs'
                  : `${results.length} matching walkthrough${results.length === 1 ? '' : 's'}`}
              </p>
              <ul
                ref={listRef}
                id={listboxId}
                role="listbox"
                aria-label="Walkthrough results"
                className={journey.searchList}
              >
                {results.map((problem, index) => (
                  <li
                    key={problem.slug}
                    id={`${listboxId}-opt-${problem.slug}`}
                    role="option"
                    aria-selected={index === active}
                  >
                    <Link
                      href={`/problems/${problem.slug}`}
                      data-active={index === active}
                      className={journey.searchOption}
                      onMouseEnter={() => setActive(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(event) => {
                        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                        event.preventDefault();
                        select(problem);
                      }}
                    >
                      <span className={journey.searchNum}>#{problem.number}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-medium text-ink">
                          {problem.title}
                        </span>
                        <span className="block truncate text-xs text-ink-muted-48">
                          {problem.tags.join(' · ')}
                        </span>
                      </span>
                      <span className={journey.searchMeta}>{problem.difficulty}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className={journey.searchEmpty} role="status" aria-live="polite">
              <p className="font-semibold text-ink mb-1">
                No walkthroughs match “{trimmed}” yet.
              </p>
              <p>
                Try a pattern like “sliding window”, a tag like “stack”, or a problem
                number — or{' '}
                <Link
                  href="/problems"
                  className="text-primary font-semibold underline underline-offset-2"
                  onClick={goAll}
                >
                  browse all walkthroughs
                </Link>
                .
              </p>
            </div>
          )}

          <div className={journey.searchFoot}>
            <span className="hidden sm:inline">↑↓ navigate · ↵ open · esc close</span>
            <span className="sm:hidden">tap a result to open</span>
            <Link href="/problems" onClick={goAll}>All problems →</Link>
          </div>
        </div>
      )}
    </div>
  );
}
