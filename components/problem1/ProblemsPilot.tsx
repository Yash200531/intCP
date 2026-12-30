'use client';

/* /problem1 pilot — the live /problems listing rebuilt in the /test1
   (Arclight) theme: same Geist type, pill nav/controls, rounded boxes
   and glow field, with spacing tightened for a listing page. Filter
   behaviour (URL params q/difficulty/pattern, popstate sync, clear-all,
   empty-state suggestions, complexity reveal) is copied from
   app/problems/page.tsx so the pilot matches live exactly; only the
   presentation differs. Live /problems is untouched. */

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Moon, Palette, Search, Sun, X } from 'lucide-react';
import ComplexityReveal from '@/components/ComplexityReveal';
import type { ProblemComplexities } from '@/lib/complexityReveal';
import { ACCENTS, type AccentId } from '@/components/test1/pilotData';
import PilotFooter from '@/components/pilots/PilotFooter';
import PilotPillNav from '@/components/pilots/PilotPillNav';
import PilotHoloBackdrop from '@/components/pilots/PilotHoloBackdrop';
import { useThemeShift } from '@/components/pilots/useThemeShift';
import { useSharedTheme } from '@/components/pilots/useSharedTheme';

type DifficultyFilter = '' | 'Easy' | 'Medium' | 'Hard';

/** Metadata-only catalog row passed from the server page. The listing
 *  only filters/renders these fields; full sections and solutions stay
 *  server-side in lib/problems and ship only on their own walkthrough
 *  pages, not in this page's JavaScript. */
export interface ProblemIndexEntry {
  slug: string;
  title: string;
  number: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  tags: string[];
  leetcodeUrl: string;
}

type Props = {
  totalProblems: number;
  patternCount: number;
  manimCount: number;
  problems: ProblemIndexEntry[];
  /** Precomputed server-side from each problem's Complexity section. */
  complexities: Record<string, ProblemComplexities>;
};

/* Same matching as lib/problems.ts filterProblems, over index rows. */
function filterProblemIndex(
  entries: ProblemIndexEntry[],
  query: string,
  difficulty?: string,
  pattern?: string,
): ProblemIndexEntry[] {
  let results = entries;
  const tokens = query
    .toLowerCase()
    .replace(/[-_/]+/g, ' ')
    .split(/\s+/)
    .map((token) => token.replace(/^#/, ''))
    .filter(Boolean);
  if (tokens.length > 0) {
    results = results.filter((p) => {
      let leetcodeSlug = '';
      try {
        const segments = new URL(p.leetcodeUrl).pathname.split('/').filter(Boolean);
        leetcodeSlug = segments[segments.length - 1] ?? '';
      } catch {
        leetcodeSlug = '';
      }
      const haystack = [
        p.title,
        p.slug,
        String(p.number),
        `#${p.number}`,
        p.difficulty,
        leetcodeSlug,
        leetcodeSlug.replace(/-/g, ' '),
        ...(p.tags ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }
  if (difficulty) {
    results = results.filter((p) => p.difficulty === difficulty);
  }
  if (pattern) {
    results = results.filter((p) => (p.tags ?? []).includes(pattern));
  }
  return results;
}

const DIFFICULTY_VALUES: DifficultyFilter[] = ['Easy', 'Medium', 'Hard'];

function readFiltersFromUrl(allPatterns: string[]) {
  const params = new URLSearchParams(window.location.search);
  const rawDifficulty = params.get('difficulty');
  const rawPattern = params.get('pattern');
  return {
    query: params.get('q')?.slice(0, 100) ?? '',
    difficulty: (DIFFICULTY_VALUES.includes(rawDifficulty as DifficultyFilter)
      ? rawDifficulty
      : '') as DifficultyFilter,
    pattern:
      rawPattern && allPatterns.includes(rawPattern) ? rawPattern : '',
  };
}

function writeFiltersToUrl(
  query: string,
  difficulty: DifficultyFilter,
  pattern: string
) {
  const params = new URLSearchParams(window.location.search);
  if (query) params.set('q', query);
  else params.delete('q');
  if (difficulty) params.set('difficulty', difficulty);
  else params.delete('difficulty');
  if (pattern) params.set('pattern', pattern);
  else params.delete('pattern');
  const search = params.toString();
  const nextUrl = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextUrl !== currentUrl) {
    // replaceState (not a router navigation): no new history entry per
    // keystroke/click, no scroll jump, and the back button still lands
    // on this exact filtered URL after a problem round-trip.
    window.history.replaceState(window.history.state, '', nextUrl);
  }
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function ProblemsPilot({ totalProblems, patternCount, manimCount, problems, complexities }: Props) {
  const allPatterns = useMemo(
    () => Array.from(new Set(problems.flatMap((p) => p.tags))).sort((a, b) => a.localeCompare(b)),
    [problems],
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const { dark, ready, toggleTheme } = useSharedTheme();
  useThemeShift(rootRef, ready ? dark : undefined);
  const [accent, setAccent] = useState<AccentId>('ember');
  const [accentOpen, setAccentOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('');
  const [patternFilter, setPatternFilter] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  /* Scroll reveals + animated counters (same pattern as /test1) */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const revealIO = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('a1-in');
            revealIO.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    root.querySelectorAll('[data-reveal]').forEach((el) => revealIO.observe(el));

    const counterIO = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          const target = Number(el.dataset.count || 0);
          const start = performance.now();
          const tick = (now: number) => {
            const t = Math.min((now - start) / 1300, 1);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = Math.round(target * eased).toLocaleString('en-US');
            if (t < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.4 },
    );
    root.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => counterIO.observe(el));
    return () => {
      revealIO.disconnect();
      counterIO.disconnect();
    };
  }, []);

  // Filter state lives in the URL (?q=&difficulty=&pattern=) so that
  // opening a problem and coming back restores the exact same view.
  function applyFilters(next: {
    query?: string;
    difficulty?: DifficultyFilter;
    pattern?: string;
  }) {
    const query = next.query ?? searchQuery;
    const difficulty = next.difficulty ?? difficultyFilter;
    const pattern = next.pattern ?? patternFilter;
    setSearchQuery(query);
    setDifficultyFilter(difficulty);
    setPatternFilter(pattern);
    writeFiltersToUrl(query, difficulty, pattern);
  }

  function clearSearch() {
    applyFilters({ query: '' });
    searchInputRef.current?.focus();
  }

  useEffect(() => {
    const syncFromUrl = () => {
      const filters = readFiltersFromUrl(allPatterns);
      setSearchQuery(filters.query);
      setDifficultyFilter(filters.difficulty);
      setPatternFilter(filters.pattern);
    };
    syncFromUrl();
    const raf = requestAnimationFrame(() => {
      if (window.location.hash === '#problems-search') {
        searchInputRef.current?.focus({ preventScroll: false });
      }
    });
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, [allPatterns]);

  const filteredProblems = filterProblemIndex(
    problems,
    searchQuery,
    difficultyFilter || undefined,
    patternFilter || undefined
  );
  const hasActiveFilters =
    searchQuery.trim() !== '' || difficultyFilter !== '' || patternFilter !== '';

  function clearAllFilters() {
    applyFilters({ query: '', difficulty: '', pattern: '' });
  }

  // Suggestions for the empty state — same scoring as live /problems.
  const suggestedProblems: ProblemIndexEntry[] = (() => {
    const tokens = searchQuery
      .toLowerCase()
      .replace(/[-_/]+/g, ' ')
      .split(/\s+/)
      .map((token) => token.replace(/^#/, ''))
      .filter(Boolean);
    const scored = problems
      .map((problem) => {
        let score = 0;
        if (patternFilter && problem.tags.includes(patternFilter)) score += 5;
        if (difficultyFilter && problem.difficulty === difficultyFilter) score += 2;
        const title = problem.title.toLowerCase();
        const slug = problem.slug.toLowerCase();
        const tags = problem.tags.map((tag) => tag.toLowerCase());
        for (const token of tokens) {
          if (String(problem.number) === token) score += 10;
          if (title.includes(token)) score += 3;
          if (slug.includes(token)) score += 2;
          if (tags.some((tag) => tag.includes(token))) score += 3;
        }
        return { problem, score };
      })
      .sort(
        (a, b) =>
          b.score - a.score || a.problem.title.localeCompare(b.problem.title)
      );
    if (scored[0] && scored[0].score > 0) {
      return scored
        .filter((entry) => entry.score > 0)
        .slice(0, 3)
        .map((entry) => entry.problem);
    }
    const starters: ProblemIndexEntry[] = [];
    for (const difficulty of ['Easy', 'Medium', 'Hard'] as const) {
      const pick = problems.find(
        (problem) =>
          problem.difficulty === difficulty &&
          !starters.some((starter) => starter.slug === problem.slug)
      );
      if (pick) starters.push(pick);
    }
    return starters.slice(0, 3);
  })();

  const difficultyOptions: { label: string; value: DifficultyFilter }[] = [
    { label: 'All', value: '' },
    { label: 'Easy', value: 'Easy' },
    { label: 'Medium', value: 'Medium' },
    { label: 'Hard', value: 'Hard' },
  ];

  return (
    <div ref={rootRef} className="a1-root" data-accent={accent} data-theme={dark ? 'dark' : 'light'}>
      {/* FLOATING PILL NAV — shared pilot pill; old upper header hidden on this pilot route. */}
      <PilotPillNav currentHref="/problems" />

      {/* HERO */}
      <div className="a1-hero-outer">
        <div className="a1-field a1-field--holo p1-hero-field">
          <PilotHoloBackdrop dark={dark} accent={accent} variation={3} />
          <div className="a1-field-grid" aria-hidden="true" />
          <div className="a1-hero-inner">
            <span className="a1-eyebrow a1-appear">
              <span className="a1-eyebrow-new">Catalog</span> All walkthroughs in one place
            </span>
            <h1 className="a1-h1 a1-appear">Every walkthrough, one calm place to browse</h1>
            <p className="a1-hero-sub a1-appear">
              Search by title, number, pattern or tag, filter by difficulty, and open any
              walkthrough — the thought process first, then Java and C++ side by side.
            </p>
            <div style={{ marginTop: 30, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="a1-btn a1-btn-dark" onClick={() => scrollToId('catalog')}>
                Browse the catalog <ArrowRight size={17} className="a1-btn-arrow" aria-hidden="true" />
              </button>
              <Link href="/manim" className="a1-btn a1-btn-ghost">See Manim scenes</Link>
            </div>
            <div className="p1-stats" data-reveal>
              <div>
                <div className="p1-stat-num" data-count={totalProblems}>{totalProblems}</div>
                <div className="p1-stat-label">walkthroughs</div>
              </div>
              <div>
                <div className="p1-stat-num" data-count={patternCount}>{patternCount}</div>
                <div className="p1-stat-label">patterns</div>
              </div>
              <div>
                <div className="p1-stat-num" data-count={manimCount}>{manimCount}</div>
                <div className="p1-stat-label">Manim scenes</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CATALOG */}
      <section id="catalog" className="a1-wrap p1-catalog">
        <h2 className="p1-h2" data-reveal>Find a walkthrough</h2>
        <p className="a1-sub p1-catalog-sub" data-reveal>
          Search by title, number or pattern — or filter by difficulty.
        </p>

        <div className="p1-panel" data-reveal>
          {/* Search */}
          <div className="p1-search">
            <Search size={18} aria-hidden="true" />
            <label htmlFor="problems-search" className="sr-only">
              Search problems
            </label>
            <input
              ref={searchInputRef}
              id="problems-search"
              type="text"
              value={searchQuery}
              onChange={(e) => applyFilters({ query: e.target.value })}
              placeholder="Search by title, number, or pattern..."
              maxLength={100}
              autoComplete="off"
              aria-label="Search problems by title, number, or pattern"
            />
            {searchQuery && (
              <button type="button" onClick={clearSearch} aria-label="Clear search" className="p1-search-clear">
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Difficulty */}
          <div className="p1-row">
            <span className="p1-row-label" id="p1-difficulty-label">Difficulty</span>
            <div className="a1-toggle" role="group" aria-labelledby="p1-difficulty-label">
              {difficultyOptions.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => applyFilters({ difficulty: option.value })}
                  className={difficultyFilter === option.value ? 'a1-on' : ''}
                  aria-pressed={difficultyFilter === option.value}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Pattern */}
          <div className="p1-row">
            <span className="p1-row-label" id="p1-pattern-label">Pattern</span>
            <div className="p1-chips" role="group" aria-labelledby="p1-pattern-label">
              <button
                type="button"
                onClick={() => applyFilters({ pattern: '' })}
                className={`p1-chip${patternFilter === '' ? ' p1-on' : ''}`}
                aria-pressed={patternFilter === ''}
              >
                All
              </button>
              {allPatterns.map((pattern) => (
                <button
                  key={pattern}
                  type="button"
                  onClick={() => applyFilters({ pattern })}
                  className={`p1-chip${patternFilter === pattern ? ' p1-on' : ''}`}
                  aria-pressed={patternFilter === pattern}
                >
                  {pattern}
                </button>
              ))}
            </div>
          </div>

          {hasActiveFilters && (
            <button type="button" onClick={clearAllFilters} className="p1-clearall">
              Clear all filters
            </button>
          )}
        </div>

        <p aria-live="polite" className="p1-showing">
          Showing {filteredProblems.length} of {totalProblems}
        </p>

        {filteredProblems.length === 0 ? (
          <div className="p1-empty">
            <h3>No problems match your search</h3>
            <p>
              Try a problem number, a title word, or a pattern like “Two Pointers” — or clear the
              filters to see every walkthrough.
            </p>
            <div className="p1-quickrow">
              <button
                type="button"
                className="p1-quick"
                onClick={() => applyFilters({ query: '1', difficulty: '', pattern: '' })}
              >
                Try #1
              </button>
              <button
                type="button"
                className="p1-quick"
                onClick={() => applyFilters({ query: 'Tree', difficulty: '', pattern: '' })}
              >
                Try “Tree”
              </button>
              <button
                type="button"
                className="p1-quick"
                onClick={() => applyFilters({ query: 'Two Pointers', difficulty: '', pattern: '' })}
              >
                Try “Two Pointers”
              </button>
              <button type="button" className="p1-quick p1-quick-primary" onClick={clearAllFilters}>
                Clear all filters
              </button>
            </div>
            {suggestedProblems.length > 0 && (
              <>
                <p className="p1-suggest-title">Start with one of these</p>
                <div className="p1-grid p1-suggest-grid">
                  {suggestedProblems.map((problem) => (
                    <Link key={problem.slug} href={`/problems/${problem.slug}`} className="p1-link" prefetch={false}>
                      <div className="p1-card">
                        <div className="p1-card-inner">
                          <PilotCardBody problem={problem} tagLimit={2} />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="p1-grid">
            {filteredProblems.map((problem) => (
              <ProblemCard key={problem.slug} problem={problem} complexities={complexities[problem.slug]} />
            ))}
          </div>
        )}
      </section>

      <PilotFooter />


      {/* FLOATING TOOLS */}
      <div className="a1-tools">
        <div style={{ position: 'relative' }}>
          {accentOpen && (
            <div className="a1-accent-menu" role="menu" aria-label="Accent color">
              <h5>Accent color</h5>
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={accent === a.id}
                  className="a1-accent-opt"
                  onClick={() => { setAccent(a.id); setAccentOpen(false); }}
                >
                  <span className="a1-accent-swatch" style={{ background: a.swatch }} aria-hidden="true" />
                  <span>{a.name}<small>{a.desc}</small></span>
                  {accent === a.id && <Check size={16} className="a1-accent-check" aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="a1-tool-btn"
            aria-label={`Accent color: ${ACCENTS.find((a) => a.id === accent)?.name}. Change accent color`}
            aria-expanded={accentOpen}
            onClick={() => setAccentOpen((v) => !v)}
          >
            <Palette size={19} aria-hidden="true" />
            <span className="a1-tool-dot" aria-hidden="true" />
          </button>
        </div>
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

function PilotCardBody({ problem, tagLimit }: { problem: ProblemIndexEntry; tagLimit?: number }) {
  const tags = tagLimit ? problem.tags.slice(0, tagLimit) : problem.tags;
  return (
    <>
      <div className="p1-card-top">
        <span className="p1-num">#{problem.number}</span>
        <span className={`p1-diff p1-diff-${problem.difficulty}`}>{problem.difficulty}</span>
      </div>
      <h3 className="p1-title">{problem.title}</h3>
      <div className="p1-tags">
        {tags.map((tag) => (
          <span key={tag} className="p1-tag">
            {tag}
          </span>
        ))}
      </div>
    </>
  );
}

function ProblemCard({
  problem,
  complexities,
}: {
  problem: ProblemIndexEntry;
  complexities?: ProblemComplexities;
}) {
  const cardBody = <PilotCardBody problem={problem} />;

  // Same rollout as live /problems: inside-box complexity reveal where
  // enabled (precomputed on the server from the problem's own Complexity
  // section), touch first-tap reveals, second tap follows the link.
  // prefetch={false}: this grid can show dozens of walkthrough links;
  // viewport-prefetching every one flooded mobile data and the origin.
  return (
    <Link href={`/problems/${problem.slug}`} className="p1-link group" prefetch={false}>
      <div className="p1-card">
        <div className="p1-card-inner">
          {complexities ? (
            <ComplexityReveal
              complexities={complexities}
              interceptTouchTap
              hint="Click again to open"
              className="h-full"
            >
              {cardBody}
            </ComplexityReveal>
          ) : (
            cardBody
          )}
        </div>
      </div>
    </Link>
  );
}
