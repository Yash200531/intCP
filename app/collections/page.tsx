import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllProblems, type ProblemData } from '@/lib/problems';
import {
  COLLECTIONS,
  getAllPatternsWithCounts,
  getCollectionProblems,
  difficultySummary,
} from '@/lib/collections';
import ClickSpark from '@/components/reactbits/ClickSpark';
import FadeContent from '@/components/reactbits/FadeContent';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import MaskedHeading from '@/components/reactbits/MaskedHeading';
import CollectionAccordionGallery from '@/components/collections/CollectionAccordionGallery';
import { COLLECTION_COVERS } from '@/lib/collection-covers';

export const metadata: Metadata = {
  title: 'Collections — intCP',
  description:
    'Learn algorithmic patterns one collection at a time inside Collections.',
};

const GITHUB_REPO_URL = 'https://github.com/Yash200531/intCP';
const GITHUB_ISSUES_URL = 'https://github.com/Yash200531/intCP/issues';

const DIFFICULTY_COLORS: Record<string, string> = {
  Easy: 'bg-green-100 text-green-800 border-green-200',
  Medium: 'bg-amber-100 text-amber-800 border-amber-200',
  Hard: 'bg-red-100 text-red-800 border-red-200',
};

export default function CollectionsPage() {
  const allProblems = getAllProblems();
  const patterns = getAllPatternsWithCounts();
  const collections = COLLECTIONS.map((collection) => ({
    collection,
    problems: getCollectionProblems(collection),
  })).filter(({ problems }) => problems.length > 0);

  return (
    <div className="mx-auto max-w-container px-6 py-12">
      {/* Page Header */}
      <header className="mb-10 w-full">
        <h1 className="text-[clamp(2rem,8.8vw,6rem)] leading-[1.02] font-extrabold tracking-[-0.04em] text-ink">
          <MaskedHeading
            segments={[
              { text: 'int' },
              { text: 'CP', tone: 'brand' },
              { text: ' collections' },
            ]}
            ariaLabel="intCP collections"
          />
        </h1>
        <p className="mt-4 max-w-[680px] text-[17px] text-ink-muted-80 leading-[1.47]">
          Walkthroughs grouped by the <strong>pattern</strong> behind them, so
          you can study one way of thinking at a time — then spot it again in
          a problem you have never seen. {collections.length} collections over{' '}
          {allProblems.length} walkthroughs and {patterns.length} patterns,
          and new pages join their collections automatically.
        </p>
        <div className="mt-6 flex max-w-[680px] flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-hairline bg-canvas-parchment px-4 py-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
            <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-green-500" />
            Open source · built in the open
          </span>
          <p className="m-0 text-sm text-ink-muted-80">
            Collections grow with the community — contributions, issues,
            suggestions and features are welcomed.
          </p>
          <span className="inline-flex flex-wrap items-center gap-2">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-pill border border-hairline bg-canvas px-3 py-1.5 text-sm font-medium text-ink no-underline transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              View on GitHub
              <span aria-hidden="true">↗</span>
            </a>
            <ClickSpark sparkColor="#ffffff"><a
              href={GITHUB_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-pill bg-primary px-3 py-1.5 text-sm font-medium text-white no-underline transition-transform hover:scale-[0.97] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
            >
              Suggest a collection
            </a></ClickSpark>
          </span>
        </div>
      </header>

      {/* Collection accordion gallery — code covers for the collection names */}
      <section aria-labelledby="collection-gallery-heading" className="mb-12">
        <h2 id="collection-gallery-heading" className="text-lg font-semibold text-ink mb-1">
          Collections, up close
        </h2>
        <p className="text-sm text-ink-muted-80 mb-4 max-w-[640px] leading-relaxed">
          Hover, focus or tap a collection to preview its code cover. Open it
          to see the walkthroughs you have saved in that pattern.
        </p>
        <CollectionAccordionGallery
          items={collections.flatMap(({ collection, problems }) => {
            const cover = COLLECTION_COVERS[collection.id];
            return cover
              ? [{ id: collection.id, name: collection.name, problemCount: problems.length, cover }]
              : [];
          })}
        />
        <p className="mt-3 text-xs text-ink-muted-48">
          Code photography from{' '}
          <a
            href="https://www.pexels.com/search/code%20on%20screen/"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-[var(--divider-soft)] underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            Pexels
          </a>
          , stored locally so the panels never depend on a third-party host.
        </p>
      </section>

      {/* Collection overview */}
      <nav aria-label="Collection index" className="mb-12">
        <FadeContent><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map(({ collection, problems }) => (
            <a
              key={collection.id}
              href={`#${collection.id}`}
              className="group block h-full rounded-xl no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <SpotlightCard className="docs-card docs-card-link h-full p-5 transition-colors group-hover:border-primary/40">
                <div className="flex items-center justify-end mb-2">
                  <span className="text-xs font-medium text-primary">
                    {problems.length}{' '}
                    {problems.length === 1 ? 'walkthrough' : 'walkthroughs'}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-ink leading-snug mb-2">
                  {collection.name}
                </h2>
                <p className="text-sm leading-relaxed text-ink-muted-80">
                  {difficultySummary(problems)}
                </p>
                <p className="mt-3 text-sm font-medium text-primary">
                  Open collection{' '}
                  <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-y-0.5">
                    ↓
                  </span>
                </p>
              </SpotlightCard>
            </a>
          ))}
        </div></FadeContent>
      </nav>

      {/* Browse by pattern */}
      <section aria-labelledby="patterns-heading" className="mb-12">
        <h2 id="patterns-heading" className="text-lg font-semibold text-ink mb-1">
          Browse by pattern
        </h2>
        <p className="text-sm text-ink-muted-80 mb-4 max-w-[560px] leading-relaxed">
          Every tag on the site, most-used first. Picking one opens the
          problems page already filtered to that pattern.
        </p>
        <FadeContent><div className="flex flex-wrap gap-2">
          {patterns.map(({ pattern, count }) => (
            <Link
              key={pattern}
              href={`/problems?pattern=${encodeURIComponent(pattern)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-pill border border-hairline bg-canvas-parchment text-ink-muted-80 no-underline transition-colors hover:border-primary/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              {pattern}
              <span className="text-xs text-ink-muted-48">{count}</span>
            </Link>
          ))}
        </div></FadeContent>
      </section>

      {/* Collection sections */}
      <div className="space-y-8">
        {collections.map(({ collection, problems }) => (
          <FadeContent key={collection.id}>
          <section
            id={collection.id}
            aria-labelledby={`${collection.id}-heading`}
            className="docs-card scroll-mt-24 p-6"
          >
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2
                id={`${collection.id}-heading`}
                className="text-xl font-semibold text-ink"
              >
                {collection.name}
              </h2>
              <p className="text-sm text-ink-muted-48">
                {problems.length}{' '}
                {problems.length === 1 ? 'walkthrough' : 'walkthroughs'} ·{' '}
                {difficultySummary(problems)}
              </p>
            </div>
            <p className="mt-2 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
              {collection.description}
            </p>
            <p className="mt-3 text-sm">
              <Link
                href={`/collections/${collection.id}/saved`}
                className="font-medium text-primary no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                Your saved problems in {collection.name} →
              </Link>
            </p>

            <ul className="m-0 mt-5 list-none divide-y divide-[var(--divider-soft)] p-0">
              {problems.map((problem) => (
                <CollectionProblemRow key={problem.slug} problem={problem} />
              ))}
            </ul>
            <p className="mt-4 text-sm text-ink-muted-48">
              Missing a walkthrough in this collection?{' '}
              <a
                href={GITHUB_ISSUES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                Suggest it on GitHub ↗
              </a>
            </p>
          </section></FadeContent>
        ))}
      </div>

      {/* Collaborate — GitHub-style contribution surface */}
      <section aria-labelledby="collaborate-heading" className="mt-12">
        <h2 id="collaborate-heading" className="mt-1 text-xl font-semibold text-ink">
          Added a feature? Show the community.
        </h2>
        <p className="mt-2 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          intCP is open source and built for contributors. Fork it, add a
          walkthrough or a new collection, and open a pull request — or start
          smaller with an issue and a suggestion.
        </p>
        <FadeContent><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SpotlightCard className="docs-card p-5">
            <h3 className="text-[15px] font-semibold text-ink">Suggest a collection</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted-80">
              See a pattern we have not grouped yet? Open an issue and tell us
              which problems belong in it.
            </p>
            <a
              href={GITHUB_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex text-sm font-medium text-primary no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              Open an issue ↗
            </a>
          </SpotlightCard>
          <SpotlightCard className="docs-card p-5">
            <h3 className="text-[15px] font-semibold text-ink">Add a walkthrough</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted-80">
              Share a different solution strategy, or a brand-new page — new
              walkthroughs join their collections automatically by tag.
            </p>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex text-sm font-medium text-primary no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              Fork on GitHub ↗
            </a>
          </SpotlightCard>
          <SpotlightCard className="docs-card p-5">
            <h3 className="text-[15px] font-semibold text-ink">Improve an explanation</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted-80">
              Rewrite a section that could be clearer, add a beginner tip, or
              fix a gap in the reasoning on an existing page.
            </p>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex text-sm font-medium text-primary no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              Contribute ↗
            </a>
          </SpotlightCard>
        </div></FadeContent>
      </section>

      {/* Footer CTA */}
      <section className="mt-12 text-center">
        <p className="text-[17px] text-ink-muted-80 leading-[1.47]">
          Prefer the full list? Every walkthrough, searchable and filterable.
        </p>
        <ClickSpark sparkColor="#ffffff"><Link
          href="/problems"
          className="mt-4 inline-flex items-center gap-2 px-[22px] py-[11px] rounded-pill bg-primary text-white font-normal text-[17px] transition-transform hover:scale-[0.97] active:scale-95 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
        >
          Browse all walkthroughs
        </Link></ClickSpark>
      </section>
    </div>
  );
}

function CollectionProblemRow({ problem }: { problem: ProblemData }) {
  return (
    <li>
      <Link
        href={`/problems/${problem.slug}`}
        className="group flex items-center gap-3 rounded-md px-2 py-3 no-underline transition-colors hover:bg-canvas-parchment focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        <span className="w-12 shrink-0 text-xs font-mono text-ink-muted-48">
          #{problem.number}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-ink group-hover:text-primary">
            {problem.title}
          </span>
          <span className="mt-0.5 block truncate text-xs text-ink-muted-48">
            {problem.tags.join(' · ')}
          </span>
        </span>
        <span
          className={`inline-block shrink-0 px-2 py-0.5 text-xs font-medium rounded border ${DIFFICULTY_COLORS[problem.difficulty]}`}
        >
          {problem.difficulty}
        </span>
      </Link>
    </li>
  );
}
