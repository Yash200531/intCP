'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { getAllProblems, filterProblems, type ProblemData } from '@/lib/problems';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import ComplexityReveal from '@/components/ComplexityReveal';
import StrokeText from '@/components/reactbits/StrokeText';
import { getProblemComplexities, isComplexityRevealEnabled } from '@/lib/complexityReveal';

const DIFFICULTY_COLORS: Record<string, string> = {
  Easy: 'bg-green-100 text-green-800 border-green-200',
  Medium: 'bg-amber-100 text-amber-800 border-amber-200',
  Hard: 'bg-red-100 text-red-800 border-red-200',
};

type DifficultyFilter = '' | 'Easy' | 'Medium' | 'Hard';

const ALL_PATTERNS = Array.from(
  new Set(getAllProblems().flatMap((p) => p.tags))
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

export default function ProblemsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('');
  const [patternFilter, setPatternFilter] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Filter state lives in the URL (?q=&difficulty=&pattern=) so that
  // opening a problem and coming back restores the exact same view.
  // Every change goes through here: React state + URL replace. Empty
  // filters write no params, so a fresh /problems opens clean and
  // "Clear all filters" removes the params again.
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
    // Initial state comes from the URL (arrivals via /problems?q=,
    // ?pattern=, or back/forward after a problem round-trip). popstate
    // re-syncs while mounted so browser back/forward between filtered
    // views also restores the matching state.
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

  const totalProblems = getAllProblems().length;
  const filteredProblems = filterProblems(
    searchQuery,
    difficultyFilter || undefined,
    patternFilter || undefined
  );
  const hasActiveFilters =
    searchQuery.trim() !== '' || difficultyFilter !== '' || patternFilter !== '';

  function clearAllFilters() {
    applyFilters({ query: '', difficulty: '', pattern: '' });
  }

  const quickActionClass =
    'rounded-pill border border-hairline bg-canvas-parchment px-3 py-1.5 text-sm text-ink-muted-80 transition-colors hover:border-primary/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50';

  // Suggestions for the empty state: closest matches first (pattern/difficulty
  // they picked, then title/tag/number near-matches for typos like "lik"),
  // falling back to a small spread of starter walkthroughs across difficulties.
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
          b.score - a.score || a.problem.title.localeCompare(b.problem.title)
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
    <div className="mx-auto max-w-container px-6 py-12">
      {/* Page Header */}
      <header className="mb-12 w-full">
        <h1 className="text-ink">
          <StrokeText
            segments={[
              { text: 'int' },
              { text: 'CP', tone: 'brand' },
              { text: ' Walkthroughs' },
            ]}
          />
        </h1>
      </header>

      {/* Search and Filter Controls */}
      <section className="mb-8 space-y-4">
        {/* Search Input — max-w-[28rem] (Tailwind md) not max-w-md: the legacy
            spacing.md token (17px) hijacks max-w-md in this Tailwind v4 setup,
            collapsing the box so typed text was invisible. */}
        <div className="relative w-full max-w-[36rem]">
          <svg
            className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-ink-muted-48"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
            />
          </svg>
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
            className="w-full rounded-pill border border-hairline bg-canvas py-3 pl-12 pr-12 text-base text-ink shadow-[0_1px_2px_rgba(28,23,19,0.06)] placeholder:text-ink-muted-48/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
            aria-label="Search problems by title, number, or pattern"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 transition-colors hover:text-ink hover:bg-canvas-parchment"
            >
              <span aria-hidden="true">&times;</span>
            </button>
          )}
        </div>

        {/* Difficulty Filter Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-ink-muted-80 mr-1">Difficulty</span>
          {difficultyOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => applyFilters({ difficulty: option.value })}
              className={`px-3 py-1.5 text-sm rounded-pill border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
                difficultyFilter === option.value
                  ? 'bg-primary text-white border-primary'
                  : 'bg-canvas-parchment text-ink-muted-80 border-hairline hover:border-primary/50'
              }`}
              aria-pressed={difficultyFilter === option.value}
            >
              {option.label}
            </button>
          ))}
        </div>

        {/* Pattern Filter Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-ink-muted-80 mr-1">Pattern</span>
          <button
            onClick={() => applyFilters({ pattern: '' })}
            className={`px-3 py-1.5 text-sm rounded-pill border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
              patternFilter === ''
                ? 'bg-primary text-white border-primary'
                : 'bg-canvas-parchment text-ink-muted-80 border-hairline hover:border-primary/50'
            }`}
            aria-pressed={patternFilter === ''}
          >
            All
          </button>
          {ALL_PATTERNS.map((pattern) => (
            <button
              key={pattern}
              onClick={() => applyFilters({ pattern })}
              className={`px-3 py-1.5 text-sm rounded-pill border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
                patternFilter === pattern
                  ? 'bg-primary text-white border-primary'
                  : 'bg-canvas-parchment text-ink-muted-80 border-hairline hover:border-primary/50'
              }`}
              aria-pressed={patternFilter === pattern}
            >
              {pattern}
            </button>
          ))}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-primary hover:text-primary-focus underline text-sm"
          >
            Clear all filters
          </button>
        )}
      </section>

      {/* Problem Cards Grid */}
      <section>
        <p aria-live="polite" className="mb-4 text-sm text-ink-muted-48">
          Showing {filteredProblems.length} of {totalProblems}
        </p>
        {filteredProblems.length === 0 ? (
          <div className="docs-card px-6 py-12 text-center sm:py-16">
            <p className="text-ink text-lg font-semibold">No problems match your search</p>
            {/* max-w-[42rem], not max-w-md: the legacy spacing.md token (17px)
                hijacks max-w-md here, which collapsed this hint to one word per line. */}
            <p className="mx-auto mt-2 max-w-[42rem] text-balance text-sm leading-relaxed text-ink-muted-80">
              Try a problem number, a title word, or a pattern like “Two Pointers” — or clear the filters to see every walkthrough.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                className={quickActionClass}
                onClick={() =>
                  applyFilters({ query: '1', difficulty: '', pattern: '' })
                }
              >
                Try #1
              </button>
              <button
                type="button"
                className={quickActionClass}
                onClick={() =>
                  applyFilters({ query: 'Tree', difficulty: '', pattern: '' })
                }
              >
                Try “Tree”
              </button>
              <button
                type="button"
                className={quickActionClass}
                onClick={() =>
                  applyFilters({
                    query: 'Two Pointers',
                    difficulty: '',
                    pattern: '',
                  })
                }
              >
                Try “Two Pointers”
              </button>
              <button
                type="button"
                onClick={clearAllFilters}
                className="rounded-pill bg-primary px-4 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                Clear all filters
              </button>
            </div>
            {suggestedProblems.length > 0 && (
              <>
                <p className="mt-10 text-sm font-semibold text-ink">
                  Start with one of these
                </p>
                <div className="mx-auto mt-3 grid max-w-[56rem] gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
                  {suggestedProblems.map((problem) => (
                    <Link
                      key={problem.slug}
                      href={`/problems/${problem.slug}`}
                      className="group block h-full rounded-xl no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    >
                      <SpotlightCard className="docs-card docs-card-link h-full p-4 transition-colors group-hover:border-primary/40">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="font-mono text-xs text-ink-muted-48">
                            #{problem.number}
                          </span>
                          <span
                            className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${DIFFICULTY_COLORS[problem.difficulty]}`}
                          >
                            {problem.difficulty}
                          </span>
                        </div>
                        <h3 className="mb-2 text-base font-semibold leading-snug text-ink">
                          {problem.title}
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                          {problem.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded border border-hairline bg-canvas-parchment px-2 py-0.5 text-xs text-ink-muted-80"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </SpotlightCard>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProblems.map((problem) => (
              <ProblemCard key={problem.slug} problem={problem} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ProblemCard({ problem }: { problem: ProblemData }) {
  const cardBody = (
    <>
      {/* Card Top: Number + Difficulty Badge */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-mono text-ink-muted-48">
          #{problem.number}
        </span>
        <span
          className={`inline-block px-2 py-0.5 text-xs font-medium rounded border ${
            DIFFICULTY_COLORS[problem.difficulty]
          }`}
        >
          {problem.difficulty}
        </span>
      </div>

      {/* Title */}
      <h3 className="text-base font-semibold text-ink leading-snug mb-3">
        {problem.title}
      </h3>

      {/* Tags */}
      <div className="flex flex-wrap gap-1.5">
        {problem.tags.map((tag) => (
          <span
            key={tag}
            className="px-2 py-0.5 text-xs bg-canvas-parchment text-ink-muted-80 rounded border border-hairline"
          >
            {tag}
          </span>
        ))}
      </div>
    </>
  );

  // Rollout (26 Dec 2026): the inside-box complexity reveal now applies
  // to every problem card — see lib/complexityReveal.ts. A card whose
  // values cannot be read still renders cardBody exactly as before.
  // Touch: first tap reveals inside the box, second tap follows the link.
  const complexities = isComplexityRevealEnabled(problem.slug)
    ? getProblemComplexities(problem)
    : null;

  return (
    <Link
      href={`/problems/${problem.slug}`}
      className="group block h-full rounded-xl no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      <SpotlightCard className="docs-card docs-card-link h-full p-5 transition-colors group-hover:border-primary/40">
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
      </SpotlightCard>
    </Link>
  );
}
