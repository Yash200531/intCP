import type { Metadata } from 'next';
import Link from 'next/link';
import { getProblemBySlug } from '@/lib/problems';
import {
  MANIM_TOPICS,
  MANIM_ANIMATIONS,
  formatManimDuration,
  getManimByTopic,
  type ManimAnimation,
} from '@/lib/manim';
import ManimPlayer from '@/components/manim/ManimPlayer';

export const metadata: Metadata = {
  title: 'Manim Visuals — intCP',
  description:
    'Short Manim animations for the intuition behind classic coding problems — water between bars, linked-list cycles, tree heights, hash-map pair matching and bracket stacks — drawn live in your browser, each linked to its full walkthrough.',
};

const GITHUB_REPO_URL = 'https://github.com/Yash200531/intCP';
const GITHUB_ISSUES_URL = 'https://github.com/Yash200531/intCP/issues';
const GITHUB_MANIM_DIR_URL = 'https://github.com/Yash200531/intCP/tree/main/manim';

export default function ManimPage() {
  const topics = MANIM_TOPICS.map((topic) => ({
    topic,
    animations: getManimByTopic(topic.id),
  })).filter(({ animations }) => animations.length > 0);

  return (
    <div className="mx-auto max-w-container px-6 py-12">
      <header className="mb-10 max-w-[680px]">
        <span className="text-sm font-mono text-ink-muted-48">
          {'// watch the intuition move'}
        </span>
        <h1 className="mt-2 text-3xl font-semibold text-ink">
          <span className="inline-flex items-baseline">
            <span className="text-ink">int</span>
            <span className="text-primary font-bold">CP</span>
          </span>{' '}
          manim
        </h1>
        <p className="mt-3 text-[17px] text-ink-muted-80 leading-[1.47]">
          Short Manim animations for the feeling behind a problem — before you
          read a single step. Every animation here is rendered live in
          your browser — no video is downloaded from the server.{' '}
          {MANIM_ANIMATIONS.length} animations across{' '}
          {topics.length} topics, and every one links to its full walkthrough
          for the approach, dry run and code. The step-by-step interactive
          visualizations on those pages still do the detailed teaching; these
          are the first watch.
        </p>
      </header>

      <nav aria-label="Manim topic index" className="mb-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map(({ topic, animations }) => (
            <a
              key={topic.id}
              href={`#${topic.id}`}
              className="group block h-full rounded-xl no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <div className="docs-card docs-card-link h-full p-5 transition-colors group-hover:border-primary/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-ink-muted-48">{'// topic'}</span>
                  <span className="text-xs font-medium text-primary">
                    {animations.length} {animations.length === 1 ? 'animation' : 'animations'}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-ink leading-snug mb-2">{topic.name}</h2>
                <p className="text-sm font-medium text-primary">
                  Watch{' '}
                  <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-y-0.5">
                    ↓
                  </span>
                </p>
              </div>
            </a>
          ))}
        </div>
      </nav>

      <div className="space-y-8">
        {topics.map(({ topic, animations }) => (
          <section
            key={topic.id}
            id={topic.id}
            aria-labelledby={`${topic.id}-heading`}
            className="docs-card scroll-mt-24 p-6"
          >
            <p className="text-xs font-mono text-ink-muted-48">{'// topic'}</p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id={`${topic.id}-heading`} className="text-xl font-semibold text-ink">
                {topic.name}
              </h2>
              <p className="text-sm text-ink-muted-48">
                {animations.length} {animations.length === 1 ? 'animation' : 'animations'}
              </p>
            </div>
            <p className="mt-2 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
              {topic.description}
            </p>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              {animations.map((animation) => (
                <ManimCard key={animation.id} animation={animation} />
              ))}
            </div>
          </section>
        ))}
      </div>

      <section aria-labelledby="collaborate-heading" className="mt-12">
        <p className="text-xs font-mono text-ink-muted-48">{'// built together'}</p>
        <h2 id="collaborate-heading" className="mt-1 text-xl font-semibold text-ink">
          Made an animation? Add yours.
        </h2>
        <p className="mt-2 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          Every Manim here is open source: the original ManimCE scene code
          sits in the{' '}
          <code className="font-fragment text-[0.9em]">manim/</code> folder of
          the repo as the design reference, and the shipped animation is its
          recreation in{' '}
          <code className="font-fragment text-[0.9em]">components/manim/scenes/</code>,
          drawn live in your browser. Add one for a walkthrough that does not
          have one yet and open a pull request — or suggest the next
          animation in an issue.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={GITHUB_MANIM_DIR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-pill border border-hairline bg-canvas px-4 py-2 text-sm font-medium text-ink no-underline transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            Browse the Manim sources <span aria-hidden="true">↗</span>
          </a>
          <a
            href={GITHUB_ISSUES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-pill bg-primary px-4 py-2 text-sm font-medium text-white no-underline transition-transform hover:scale-[0.97] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
          >
            Suggest an animation
          </a>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-pill border border-hairline bg-canvas px-4 py-2 text-sm font-medium text-ink no-underline transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            View on GitHub <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>

      <section className="mt-12 text-center">
        <p className="text-[17px] text-ink-muted-80 leading-[1.47]">
          Ready for the steps, dry runs and code behind an animation?
        </p>
        <Link
          href="/problems"
          className="mt-4 inline-flex items-center gap-2 px-[22px] py-[11px] rounded-pill bg-primary text-white font-normal text-[17px] transition-transform hover:scale-[0.97] active:scale-95 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
        >
          Browse all walkthroughs
        </Link>
      </section>
    </div>
  );
}

function ManimCard({ animation }: { animation: ManimAnimation }) {
  const problem = getProblemBySlug(animation.problemSlug);
  const duration = formatManimDuration(animation.durationSeconds);

  return (
    <article className="h-full overflow-hidden rounded-xl border border-hairline bg-canvas">
      <ManimPlayer
        slug={animation.problemSlug}
        title={animation.title}
        durationSeconds={animation.durationSeconds}
      />
      <div className="p-5">
        <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted-48">
          <span className="font-mono">{'// manim'}</span>
          {duration && <span>{duration}</span>}
          {problem && <span>#{problem.number}</span>}
          {problem && (
            <span
              className={`inline-block px-2 py-0.5 font-medium rounded border ${
                problem.difficulty === 'Easy'
                  ? 'bg-green-100 text-green-800 border-green-200'
                  : problem.difficulty === 'Medium'
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-red-100 text-red-800 border-red-200'
              }`}
            >
              {problem.difficulty}
            </span>
          )}
        </div>
        <h3 className="text-[17px] font-semibold text-ink leading-snug">{animation.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted-80">{animation.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Link
            href={`/problems/${animation.problemSlug}`}
            className="font-medium text-primary no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            Full walkthrough →
          </Link>
          <a
            href={`https://github.com/Yash200531/intCP/blob/main/manim/${animation.sourceFile}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink-muted-80 no-underline hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            Source <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </article>
  );
}
