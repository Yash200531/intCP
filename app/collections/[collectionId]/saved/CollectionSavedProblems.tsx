'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ProblemData } from '@/lib/problems';

function difficultyStyles(difficulty: ProblemData['difficulty']): string {
  switch (difficulty) {
    case 'Easy':
      return 'bg-green-100 border-green-200 text-green-800';
    case 'Medium':
      return 'bg-yellow-100 border-yellow-200 text-yellow-800';
    case 'Hard':
      return 'bg-red-100 border-red-200 text-red-800';
  }
}

interface Props {
  collectionId: string;
  collectionName: string;
  initialProblems: ProblemData[];
}

/**
 * The signed-in user's saved problems in one chosen collection.
 *
 * Removal mirrors Yours: optimistic in the browser, then confirmed by
 * POST /api/saved exactly as { slug, saved: false }; anything else rolls
 * the row back. The server page supplies this user's already-filtered
 * initial list, so no other account's saves can appear here.
 */
export default function CollectionSavedProblems({
  collectionId,
  collectionName,
  initialProblems,
}: Props) {
  const [problems, setProblems] = useState(initialProblems);
  const [removing, setRemoving] = useState<string | null>(null);

  async function remove(slug: string) {
    if (removing) return;
    const previous = problems;
    setRemoving(slug);
    setProblems((current) => current.filter((problem) => problem.slug !== slug));
    try {
      const res = await fetch('/api/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ slug, saved: false }),
      });
      const data = (await res.json().catch(() => null)) as { saved?: unknown } | null;
      if (!res.ok || data?.saved !== false) {
        setProblems(previous);
      }
    } catch {
      setProblems(previous);
    } finally {
      setRemoving(null);
    }
  }

  if (problems.length === 0) {
    return (
      <>
        <h2 className="mb-4 text-lg font-semibold text-ink">Your saved problems</h2>
        <div className="docs-card px-6 py-12 text-center sm:py-16">
        <p className="m-0 text-base font-semibold text-ink">
          No saved problems in {collectionName} yet
        </p>
        <p className="mx-auto mt-2 max-w-[460px] text-sm leading-relaxed text-ink-muted-80">
          Open any walkthrough in this collection and press Save — it will
          wait for you on this page and in Yours.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`/collections#${collectionId}`}
            className="inline-flex h-9 items-center rounded-pill bg-primary px-4 text-sm font-semibold text-white no-underline shadow-sm transition-colors hover:bg-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            Open {collectionName} walkthroughs
          </Link>
          <Link
            href="/problems"
            className="inline-flex h-9 items-center rounded-pill border border-hairline bg-surface-pearl px-4 text-sm font-medium text-ink no-underline transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            Browse problems
          </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-ink">
        Your saved problems · {problems.length}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label={`Your saved problems in ${collectionName}`}>
      {problems.map((problem) => (
        <li
          key={problem.slug}
          className="flex items-center gap-3 rounded-xl border border-hairline bg-canvas-parchment px-4 py-3"
        >
          <Link
            href={`/problems/${problem.slug}`}
            className="group min-w-0 flex-1 rounded-md no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-mono text-xs text-ink-muted-48">#{problem.number}</span>
              <span className="text-[15px] font-semibold leading-snug text-ink group-hover:text-primary">
                {problem.title}
              </span>
              <span
                className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${difficultyStyles(problem.difficulty)}`}
              >
                {problem.difficulty}
              </span>
            </span>
            {problem.tags.length > 0 ? (
              <span className="mt-1.5 flex flex-wrap gap-1.5">
                {problem.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-hairline bg-surface-pearl px-2 py-0.5 text-xs text-ink-muted-80"
                  >
                    {tag}
                  </span>
                ))}
              </span>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={() => void remove(problem.slug)}
            disabled={removing === problem.slug}
            aria-label={`Remove ${problem.title} from your saved problems`}
            className="shrink-0 rounded px-1 py-1 text-xs font-medium text-ink-muted-80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {removing === problem.slug ? 'Removing…' : 'Remove'}
          </button>
        </li>
        ))}
      </ul>
    </>
  );
}
