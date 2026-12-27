'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { getProblemBySlug, type ProblemData } from '@/lib/problems';
import type { AuthUser } from './useSession';
import TextPressure from '@/components/reactbits/TextPressure';
import MemberCard from '@/components/reactbits/MemberCard';
import SupportInbox from '@/components/support/SupportInbox';
import SavedProblemsAccordion, { type SavedGroup } from './SavedProblemsAccordion';
import { COLLECTIONS } from '@/lib/collections';

interface SavedEntry {
  slug: string;
  savedAt: string;
}

type LoadState = 'loading' | 'ready' | 'error';

/**
 * The signed-in "Yours" home: the playground (login-only, linked here
 * instead of the main menu) and the walkthroughs this user saved.
 * Server gate lives in app/yours/page.tsx and AuthGuard re-checks on the
 * client; the saved list itself always comes from GET /api/saved, which
 * keys strictly by the verified session user.
 */
export default function YoursSections({ user }: { user: AuthUser }) {
  const [state, setState] = useState<LoadState>('loading');
  const [entries, setEntries] = useState<SavedEntry[]>([]);
  const [removing, setRemoving] = useState<string | null>(null);

  const fetchEntries = useCallback(async (): Promise<SavedEntry[]> => {
    const res = await fetch('/api/saved', { credentials: 'same-origin' });
    if (!res.ok) throw new Error('load failed');
    const data = (await res.json().catch(() => null)) as { saved?: SavedEntry[] } | null;
    return Array.isArray(data?.saved) ? data.saved : [];
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchEntries()
      .then((list) => {
        if (!cancelled) {
          setEntries(list);
          setState('ready');
        }
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [fetchEntries]);

  async function retry() {
    setState('loading');
    try {
      setEntries(await fetchEntries());
      setState('ready');
    } catch {
      setState('error');
    }
  }

  async function remove(slug: string) {
    if (removing) return;
    const previous = entries;
    setRemoving(slug);
    setEntries((current) => current.filter((entry) => entry.slug !== slug));
    try {
      const res = await fetch('/api/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ slug, saved: false }),
      });
      const data = (await res.json().catch(() => null)) as { saved?: unknown } | null;
      if (!res.ok || data?.saved !== false) {
        setEntries(previous);
      }
    } catch {
      setEntries(previous);
    } finally {
      setRemoving(null);
    }
  }

  const savedProblems = entries
    .map((entry) => ({ entry, problem: getProblemBySlug(entry.slug) }))
    .filter(
      (item): item is { entry: SavedEntry; problem: ProblemData } => Boolean(item.problem),
    );

  const savedGroups: SavedGroup[] = COLLECTIONS.map((collection) => ({
    id: collection.id,
    name: collection.name,
    description: collection.description,
    items: savedProblems
      .filter(({ problem }) => problem.tags.some((tag) => collection.tags.includes(tag)))
      .map(({ problem }) => ({ problem })),
  })).filter((group) => group.items.length > 0);
  const groupedSlugs = new Set(savedGroups.flatMap((group) => group.items.map((item) => item.problem.slug)));
  const otherSaved = savedProblems.filter(({ problem }) => !groupedSlugs.has(problem.slug));
  if (otherSaved.length > 0) {
    savedGroups.push({
      id: 'other-saved',
      name: 'More saved problems',
      items: otherSaved.map(({ problem }) => ({ problem })),
    });
  }

  const handle = user.displayUsername ?? user.username;

  return (
    <div className="mx-auto max-w-container px-6 py-12">
      <header className="mb-10 flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          {handle ? (
            <span className="font-mono text-sm text-ink-muted-48">@{handle}</span>
          ) : null}
          <h1 className="mt-2 text-[clamp(3rem,12vw,6.5rem)] font-semibold leading-[1.02] tracking-tight text-ink"><TextPressure text="Yours" /></h1>
          <p className="mt-4 max-w-[560px] text-[clamp(1.25rem,3.2vw,1.75rem)] leading-[1.35] text-ink-muted-80">
            Your corner of intCP: the playground and every walkthrough you save. Saved problems stay
            with your account, so they are here whenever you sign in.
          </p>
        </div>
        <div className="mx-auto flex w-[320px] max-w-full shrink-0 justify-center lg:mx-0 lg:justify-end">
          <MemberCard name={user.name} handle={handle} />
        </div>
      </header>

      <section aria-label="Playground" className="docs-card mb-12 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-[560px]">
            <h2 className="m-0 text-lg font-semibold text-ink">Playground</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted-80">
              Write a full Java program, give it Scanner input, and run it right in your browser.
            </p>
          </div>
          <Link
            href="/playground"
            className="inline-flex h-9 shrink-0 items-center rounded-pill bg-primary px-4 text-sm font-semibold text-white no-underline shadow-sm transition-colors hover:bg-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            Open the playground
          </Link>
        </div>
      </section>

      <section id="saved" aria-label="Saved problems" className="scroll-mt-24">
        <h2 className="text-[22px] font-semibold tracking-tight text-ink">Saved problems</h2>
        <hr className="mb-6 mt-3 border-hairline" />

        {state === 'loading' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            <p role="status" className="sr-only">
              Loading your saved problems…
            </p>
            {[0, 1, 2].map((index) => (
              <div key={index} aria-hidden="true" className="docs-card h-[132px] animate-pulse" />
            ))}
          </div>
        ) : state === 'error' ? (
          <div className="docs-card px-6 py-10 text-center">
            <p className="m-0 text-[15px] text-ink-muted-80">
              Your saved problems could not be loaded.
            </p>
            <button
              type="button"
              onClick={() => void retry()}
              className="mt-4 inline-flex h-9 items-center rounded-pill border border-hairline bg-surface-pearl px-4 text-sm font-medium text-ink transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Try again
            </button>
          </div>
        ) : savedProblems.length === 0 ? (
          <div className="docs-card px-6 py-12 text-center sm:py-16">
            <p className="m-0 text-base font-semibold text-ink">No saved problems yet</p>
            <p className="mx-auto mt-2 max-w-[440px] text-sm leading-relaxed text-ink-muted-80">
              Open any walkthrough and press <span className="font-medium text-ink">Save</span> — it
              will wait for you here.
            </p>
            <Link
              href="/problems"
              className="mt-5 inline-flex h-9 items-center rounded-pill bg-primary px-4 text-sm font-semibold text-white no-underline shadow-sm transition-colors hover:bg-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              Browse problems
            </Link>
          </div>
        ) : (
          <SavedProblemsAccordion
            groups={savedGroups}
            removing={removing}
            onRemove={(slug) => void remove(slug)}
          />
        )}
      </section>

      <div className="mt-12" id="inbox">
        <SupportInbox mode="user" />
      </div>
    </div>
  );
}
