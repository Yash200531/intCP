import Link from 'next/link';
import type { Metadata } from 'next';
import { currentUser } from '@clerk/nextjs/server';
import { getSavedProblems } from '@/actions/bookmarks';
import { getProblemBySlug } from '@/lib/problems';
import ReviewQueue from '@/components/ReviewQueue';

export const metadata: Metadata = {
  title: 'My Progress — intCP',
  description: 'Your daily review queue and saved problem collection.',
};

function getDifficultyColor(difficulty: string): string {
  switch (difficulty) {
    case 'Easy':
      return 'text-green-600 bg-green-50 border-green-200';
    case 'Medium':
      return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    case 'Hard':
      return 'text-red-600 bg-red-50 border-red-200';
    default:
      return 'text-ink-muted-80 bg-canvas-parchment border-hairline';
  }
}

export default async function ProgressPage() {
  const user = await currentUser();
  const savedSlugs = await getSavedProblems();
  const savedProblems = savedSlugs
    .map((slug) => getProblemBySlug(slug))
    .filter((p) => p !== undefined);

  return (
    <main className="min-h-screen bg-canvas-parchment">

      <div className="max-w-container mx-auto px-6 py-12">
        {/* Header */}
        <header className="mb-10">
          <h1 className="text-2xl font-semibold text-ink tracking-tight">
            Welcome back{user?.firstName ? `, ${user.firstName}` : ''}.
          </h1>
          <p className="text-sm text-ink-muted-48 mt-1">
            Your spaced repetition queue and saved collection.
          </p>
        </header>

        {/* Section 1: Daily Review Queue */}
        <section className="mb-12">
          <h2 className="text-sm font-medium text-ink-muted-48 uppercase tracking-wider mb-4">
            Daily Review Queue
          </h2>
          <div className="w-full">
            <ReviewQueue />
          </div>
        </section>

        {/* Section 2: Saved Problems */}
        <section>
          <h2 className="text-sm font-medium text-ink-muted-48 uppercase tracking-wider mb-4">
            Saved Problems
          </h2>

          {savedProblems.length === 0 ? (
            <div className="w-full bg-surface-pearl border border-hairline rounded-lg shadow-sm p-8 text-center">
              <div className="text-4xl mb-3 opacity-40">📑</div>
              <h3 className="text-ink text-base font-semibold mb-1">
                No saved problems yet
              </h3>
              <p className="text-ink-muted-48 text-sm mb-4">
                Bookmark problems to build your collection.
              </p>
              <Link
                href="/problems"
                className="inline-flex items-center px-4 py-2 bg-primary text-white text-sm font-medium rounded-pill hover:bg-primary-focus transition-colors no-underline"
              >
                Browse Problems
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedProblems.map((problem) => (
                <Link
                  key={problem.slug}
                  href={`/problems/${problem.slug}`}
                  className="block bg-surface-pearl border border-hairline rounded-lg p-5 shadow-sm transition-all hover:shadow-md no-underline"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-fragment text-xs text-ink-muted-48">
                      #{problem.number}
                    </span>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded border ${getDifficultyColor(problem.difficulty)}`}
                    >
                      {problem.difficulty}
                    </span>
                  </div>
                  <h3 className="text-sm font-medium text-ink mb-2 leading-snug">
                    {problem.title}
                  </h3>
                  <div className="flex flex-wrap gap-1">
                    {problem.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] text-ink-muted-48 bg-canvas-parchment px-1.5 py-0.5 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
