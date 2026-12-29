'use client';

/* /problems1 pilot — the live /problems listing rebuilt in the /yours
   warm three-pane workspace theme (peach backdrop, white rounded shell,
   warm rail tones from app/yours1/yours1.css). Filter behaviour (URL
   params q/difficulty/pattern, popstate sync, clear-all, empty-state
   suggestions with the live scoring, complexity reveal) is copied from
   app/problems/page.tsx so the pilot matches live exactly; only the
   presentation differs. The pilot root follows the site theme via
   useTheme (resolvedTheme), exactly like YoursPilot, so light and dark
   blend with the rest of the site. Live /problems and the singular
   /problem1 pilot are untouched. */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { Search, X } from 'lucide-react';
import { getAllProblems, filterProblems, type ProblemData } from '@/lib/problems';
import ComplexityReveal from '@/components/ComplexityReveal';
import {
  getProblemComplexities,
  isComplexityRevealEnabled,
} from '@/lib/complexityReveal';
import PilotFooter from '@/components/pilots/PilotFooter';

type DifficultyFilter = '' | 'Easy' | 'Medium' | 'Hard';

type Props = {
  totalProblems: number;
  patternCount: number;
  manimCount: number;
};

const ALL_PATTERNS = Array.from(
  new Set(getAllProblems().flatMap((p) => p.tags)),
).sort((a, b) => a.localeCompare(b));

const DIFFICULTY_VALUES: DifficultyFilter[] = ['Easy', 'Medium', 'Hard'];

function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const rawDifficulty = params.get('difficulty');
  const rawPattern = params.get('pattern');
  return {
    query: params.get('q')?.slice(0, 100) ?? '',
    difficulty: (DIFFICULTY_VALUES.includes(rawDifficulty as DifficultyFilter)
      ? rawDifficulty
      : '') as DifficultyFilter,
    pattern:
      rawPattern && ALL_PATTERNS.includes(rawPattern) ? rawPattern : '',
  };
}

function writeFiltersToUrl(
  query: string,
  difficulty: DifficultyFilter,
  pattern: string,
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

export default function ProblemsPilot({
  totalProblems,
  patternCount,
  manimCount,
}: Props) {
  const { resolvedTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('');
  const [patternFilter, setPatternFilter] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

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
    // Initial state comes from the URL (arrivals via ?q=, ?pattern=, or
    // back/forward after a problem round-trip). popstate re-syncs while
    // mounted so browser back/forward between filtered views also
    // restores the matching state.
    const syncFromUrl = () => {
      const filters = readFiltersFromUrl();
      setSearchQuery(filters.query);
      setDifficultyFilter(filters.difficulty);
      setPatternFilter(filters.pattern);
    };
    syncFromUrl();
    // Landing from the header search affordance (#problems-search).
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
  }, []);

  const filteredProblems = filterProblems(
    searchQuery,
    difficultyFilter || undefined,
    patternFilter || undefined,
  );
  const hasActiveFilters =
    searchQuery.trim() !== '' || difficultyFilter !== '' || patternFilter !== '';

  function clearAllFilters() {
    applyFilters({ query: '', difficulty: '', pattern: '' });
  }

  // Suggestions for the empty state — same scoring as live /problems.
  const suggestedProblems: ProblemData[] = (() => {
    const tokens = searchQuery
      .toLowerCase()
      .replace(/[-_/]+/g, ' ')
      .split(/\s+/)
      .map((token) => token.replace(/^#/, ''))
      .filter(Boolean);
    const scored = getAllProblems()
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
          b.score - a.score || a.problem.title.localeCompare(b.problem.title),
      );
    if (scored[0] && scored[0].score > 0) {
      return scored
        .filter((entry) => entry.score > 0)
        .slice(0, 3)
        .map((entry) => entry.problem);
    }
    const starters: ProblemData[] = [];
    for (const difficulty of ['Easy', 'Medium', 'Hard'] as const) {
      const pick = getAllProblems().find(
        (problem) =>
          problem.difficulty === difficulty &&
          !starters.some((starter) => starter.slug === problem.slug),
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

  const dark = resolvedTheme === 'dark';

  return (
        <div className="a1-root" data-theme={dark ? 'dark' : 'light'}>
      <div className="ps1-backdrop">
        <div className="ps1-shell">
          {/* ------- header row, echoing the /yours workspace ------- */}
          <div className="ps1-head">
            <div className="ps1-brandrow">
              <span className="ps1-ws-badge" aria-hidden="true">{'{ }'}</span>
              <span className="ps1-brand">intCP</span>
              <span className="ps1-brand-sep" aria-hidden="true">/</span>
              <span className="ps1-brand-sub">problems</span>
            </div>
            <nav className="ps1-headnav" aria-label="Pilot page sections">
              <Link href="/problems" className="ps1-headlink">Classic problems</Link>
              <Link href="/collections" className="ps1-headlink">Collections</Link>
              <Link href="/manim" className="ps1-headlink">Manim</Link>
              <Link href="/yours" className="ps1-headlink">Yours</Link>
            </nav>
          </div>

          <header className="ps1-herohead">
            <span className="ps1-eyebrow">
              <span className="ps1-eyebrow-new">Pilot</span>
              /problems in the /yours theme
            </span>
            <h1 className="ps1-h1">Walkthroughs</h1>
            <p className="ps1-sub">
              The same catalog, search and filters as the live problems page — rebuilt
              inside the warm /yours shell.
            </p>
            <div className="ps1-stats" aria-label="Catalog totals">
              <span><strong>{totalProblems}</strong> walkthroughs</span>
              <span aria-hidden="true">·</span>
              <span><strong>{patternCount}</strong> patterns</span>
              <span aria-hidden="true">·</span>
              <span><strong>{manimCount}</strong> Manim scenes</span>
            </div>
          </header>

          {/* ------- search + filters ------- */}
          <section className="ps1-panel" aria-label="Search and filters">
            <div className="ps1-search">
              <Search size={17} aria-hidden="true" />
              <label htmlFor="problems-search" className="sr-only">
                Search problems
              </label>
              <input
                ref={searchInputRef}
                id="problems-search"
                type="text"
                value={searchQuery}
                onChange={(e) => applyFilters({ query: e.target.value })}
                placeholder="Search problems"
                maxLength={100}
                autoComplete="off"
                aria-label="Search problems by title, number, or pattern"
              />
              <kbd aria-hidden="true">⌘K</kbd>
              {searchQuery && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="ps1-search-clear"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="ps1-row">
              <span className="ps1-row-label" id="ps1-difficulty-label">Difficulty</span>
              <div className="ps1-chips" role="group" aria-labelledby="ps1-difficulty-label">
                {difficultyOptions.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => applyFilters({ difficulty: option.value })}
                    className={`ps1-chip${difficultyFilter === option.value ? ' ps1-on' : ''}`}
                    aria-pressed={difficultyFilter === option.value}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ps1-row">
              <span className="ps1-row-label" id="ps1-pattern-label">Pattern</span>
              <div className="ps1-chips" role="group" aria-labelledby="ps1-pattern-label">
                <button
                  type="button"
                  onClick={() => applyFilters({ pattern: '' })}
                  className={`ps1-chip${patternFilter === '' ? ' ps1-on' : ''}`}
                  aria-pressed={patternFilter === ''}
                >
                  All
                </button>
                {ALL_PATTERNS.map((pattern) => (
                  <button
                    key={pattern}
                    type="button"
                    onClick={() => applyFilters({ pattern })}
                    className={`ps1-chip${patternFilter === pattern ? ' ps1-on' : ''}`}
                    aria-pressed={patternFilter === pattern}
                  >
                    {pattern}
                  </button>
                ))}
              </div>
            </div>

            {hasActiveFilters && (
              <button type="button" onClick={clearAllFilters} className="ps1-clearall">
                Clear all filters
              </button>
            )}
          </section>

          {/* ------- results ------- */}
          <p aria-live="polite" className="ps1-showing">
            Showing {filteredProblems.length} of {totalProblems}
          </p>

          {filteredProblems.length === 0 ? (
            <div className="ps1-empty">
              <h2 className="ps1-empty-title">No problems match your search</h2>
              <p>
                Try a problem number, a title word, or a pattern like “Two Pointers” — or clear the
                filters to see every walkthrough.
              </p>
              <div className="ps1-quickrow">
                <button
                  type="button"
                  className="ps1-quick"
                  onClick={() => applyFilters({ query: '1', difficulty: '', pattern: '' })}
                >
                  Try #1
                </button>
                <button
                  type="button"
                  className="ps1-quick"
                  onClick={() => applyFilters({ query: 'Tree', difficulty: '', pattern: '' })}
                >
                  Try “Tree”
                </button>
                <button
                  type="button"
                  className="ps1-quick"
                  onClick={() => applyFilters({ query: 'Two Pointers', difficulty: '', pattern: '' })}
                >
                  Try “Two Pointers”
                </button>
                <button type="button" className="ps1-quick ps1-quick-primary" onClick={clearAllFilters}>
                  Clear all filters
                </button>
              </div>
              {suggestedProblems.length > 0 && (
                <>
                  <p className="ps1-suggest-title">Start with one of these</p>
                  <div className="ps1-grid ps1-suggest-grid">
                    {suggestedProblems.map((problem) => (
                      <Link key={problem.slug} href={`/problems/${problem.slug}`} className="ps1-link">
                        <div className="ps1-card">
                          <PilotCardBody problem={problem} tagLimit={2} />
                        </div>
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="ps1-grid">
              {filteredProblems.map((problem) => (
                <ProblemCard key={problem.slug} problem={problem} />
              ))}
            </div>
          )}
        </div>

        <PilotFooter />

        <p className="a1-pilot-note">
          Pilot page — /problems1. The classic <Link href="/problems">/problems</Link> is unchanged and live.
        </p>
      </div>
    </div>
  );
}

function PilotCardBody({ problem, tagLimit }: { problem: ProblemData; tagLimit?: number }) {
  const tags = tagLimit ? problem.tags.slice(0, tagLimit) : problem.tags;
  return (
    <>
      <div className="ps1-card-top">
        <span className="ps1-num">#{problem.number}</span>
        <span className={`ps1-diff ps1-diff-${problem.difficulty}`}>{problem.difficulty}</span>
      </div>
      <h3 className="ps1-title">{problem.title}</h3>
      <div className="ps1-tags">
        {tags.map((tag) => (
          <span key={tag} className="ps1-tag">
            {tag}
          </span>
        ))}
      </div>
    </>
  );
}

function ProblemCard({ problem }: { problem: ProblemData }) {
  const cardBody = <PilotCardBody problem={problem} />;

  // Same rollout as live /problems: inside-box complexity reveal where
  // enabled, touch first-tap reveals, second tap follows the link.
  const complexities = isComplexityRevealEnabled(problem.slug)
    ? getProblemComplexities(problem)
    : null;

  return (
    <Link href={`/problems/${problem.slug}`} className="ps1-link group">
      <div className="ps1-card">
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
    </Link>
  );
}
