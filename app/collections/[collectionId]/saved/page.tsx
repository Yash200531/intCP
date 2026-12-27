import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { auth } from '@/lib/auth';
import {
  difficultySummary,
  getCollectionById,
  getCollectionProblems,
} from '@/lib/collections';
import { COLLECTION_COVERS } from '@/lib/collection-covers';
import { listSavedProblems } from '@/lib/saved-problems';
import CollectionSavedProblems from './CollectionSavedProblems';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ collectionId: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { collectionId } = await params;
  const collection = getCollectionById(collectionId);
  if (!collection) return { title: 'Collection not found — intCP' };
  return {
    title: `${collection.name} saved problems — intCP`,
    description: `Your saved intCP walkthroughs in the ${collection.name} collection.`,
    robots: { index: false, follow: false },
  };
}

/**
 * The chosen collection page reached from a Collections panel: all of
 * the signed-in user's saved problems that belong to this collection.
 *
 * The user id always comes from the verified Better Auth session and the
 * saved slugs from listSavedProblems(userId); the collection match is
 * the same tag union used everywhere else. Guests get an honest sign-in
 * state here rather than Yours' redirect, because this page is also the
 * destination of public collection panels.
 */
export default async function CollectionSavedPage({ params }: Props) {
  const { collectionId } = await params;
  const collection = getCollectionById(collectionId);
  if (!collection) notFound();

  const cover = COLLECTION_COVERS[collection.id];
  const collectionProblems = getCollectionProblems(collection);

  let user: { id: string } | null = null;
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    user = session?.user?.id ? { id: session.user.id } : null;
  } catch {
    user = null;
  }

  let savedProblems: ReturnType<typeof getCollectionProblems> = [];
  let loadFailed = false;
  if (user) {
    try {
      const entries = await listSavedProblems(user.id);
      const savedSlugs = new Set(entries.map((entry) => entry.slug));
      savedProblems = collectionProblems.filter((problem) => savedSlugs.has(problem.slug));
    } catch (error) {
      console.error('[collections] saved list failed', error);
      loadFailed = true;
    }
  }

  const savedPath = `/collections/${collection.id}/saved`;

  return (
    <div className="mx-auto max-w-container px-6 py-12">
      <nav aria-label="Collection saved problems" className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <Link
          href="/collections"
          className="font-medium text-primary no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          ← All collections
        </Link>
        <Link
          href={`/collections#${collection.id}`}
          className="font-medium text-primary no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          {collection.name} walkthroughs
        </Link>
        {user ? (
          <Link
            href="/yours#saved"
            className="font-medium text-primary no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            Yours
          </Link>
        ) : null}
      </nav>

      <header className="docs-card mb-8 overflow-hidden">
        {cover ? (
          <div className="relative h-48 sm:h-56">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cover.src}
              alt={cover.alt}
              width={1200}
              height={800}
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
            />
            <a
              href={cover.creditUrl}
              target="_blank"
              rel="noreferrer"
              className="absolute right-4 bottom-3 text-[11px] text-white/85 underline decoration-white/40 underline-offset-2 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              Photo: {cover.credit}
            </a>
          </div>
        ) : null}
        <div className="p-6 sm:p-8">
          <p className="m-0 font-mono text-xs font-semibold tracking-[0.08em] text-primary uppercase">
            {collectionProblems.length}{' '}
            {collectionProblems.length === 1 ? 'walkthrough' : 'walkthroughs'} ·{' '}
            {difficultySummary(collectionProblems)}
          </p>
          <h1 className="mt-2 text-[clamp(2rem,6vw,3.5rem)] leading-[1.05] font-extrabold tracking-[-0.03em] text-ink">
            {collection.name}
          </h1>
          <p className="mt-3 max-w-[680px] text-[15px] leading-relaxed text-ink-muted-80">
            {collection.description}
          </p>
          <h2 className="mt-6 text-lg font-semibold text-ink">
            {user && !loadFailed
              ? `Your saved problems · ${savedProblems.length}`
              : 'Your saved problems'}
          </h2>
        </div>
      </header>

      {!user ? (
        <div className="docs-card px-6 py-12 text-center sm:py-16">
          <p className="m-0 text-base font-semibold text-ink">
            Sign in to see your saved problems in {collection.name}
          </p>
          <p className="mx-auto mt-2 max-w-[480px] text-sm leading-relaxed text-ink-muted-80">
            Saved walkthroughs belong to your account, so this page can only
            show yours after you sign in. The full {collection.name} collection
            is open to everyone.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`/login?next=${encodeURIComponent(savedPath)}`}
              className="inline-flex h-9 items-center rounded-pill bg-primary px-4 text-sm font-semibold text-white no-underline shadow-sm transition-colors hover:bg-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              Sign in
            </Link>
            <Link
              href={`/collections#${collection.id}`}
              className="inline-flex h-9 items-center rounded-pill border border-hairline bg-surface-pearl px-4 text-sm font-medium text-ink no-underline transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Browse {collection.name} walkthroughs
            </Link>
          </div>
        </div>
      ) : loadFailed ? (
        <div className="docs-card px-6 py-12 text-center sm:py-16">
          <p className="m-0 text-base font-semibold text-ink">
            Your saved problems could not be loaded.
          </p>
          <p className="mx-auto mt-2 max-w-[460px] text-sm leading-relaxed text-ink-muted-80">
            Nothing was changed. Try loading this page again.
          </p>
          <Link
            href={savedPath}
            className="mt-6 inline-flex h-9 items-center rounded-pill border border-hairline bg-surface-pearl px-4 text-sm font-medium text-ink no-underline transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            Try again
          </Link>
        </div>
      ) : (
        <CollectionSavedProblems
          collectionId={collection.id}
          collectionName={collection.name}
          initialProblems={savedProblems}
        />
      )}
    </div>
  );
}
