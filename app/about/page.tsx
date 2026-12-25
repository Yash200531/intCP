import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About — intCP',
  description:
    'About intCP — visual walkthroughs, client-rendered Manim animations, a browser Java playground and pattern collections for understanding how problems are solved.',
};

const GITHUB_REPO_URL = 'https://github.com/Yash200531/intCP';

const FEATURES = [
  {
    href: '/problems',
    eyebrow: '// walkthroughs',
    title: 'Problem walkthroughs',
    description:
      'Every walkthrough works through a problem step by step — statement, intuition, approach, dry run, complexity, Java and C++ solutions, pitfalls and further reading — so you see the thinking, not just the final code.',
    cta: 'Browse walkthroughs',
  },
  {
    href: '/manim',
    eyebrow: '// manim',
    title: 'Animations, rendered live',
    description:
      'Short Manim scenes show the feeling behind a problem before you read a step. Each one is recreated and drawn live in your browser — no video is downloaded or streamed from the server.',
    cta: 'Watch the animations',
  },
  {
    href: '/playground',
    eyebrow: '// playground',
    title: 'Run Java in your browser',
    description:
      'Write a full Java program with Scanner input, or edit just the logic inside a walkthrough. Code compiles and runs entirely in your browser — nothing is uploaded and no Java runs on the intCP server.',
    cta: 'Open the playground',
  },
  {
    href: '/collections',
    eyebrow: '// collections',
    title: 'Learn one pattern at a time',
    description:
      'Walkthroughs grouped by the pattern behind them, so you can study one way of thinking and then spot it again in a problem you have never seen. New pages join their collections automatically.',
    cta: 'Explore collections',
  },
];

const CONTRIBUTIONS = [
  {
    title: 'Improve explanations',
    desc: 'Rewrite sections that could be clearer. Add beginner tips. Fix gaps in reasoning.',
  },
  {
    title: 'Add approaches',
    desc: 'Share a different solution strategy. Explain trade-offs against the existing approach.',
  },
  {
    title: 'Build visualizations',
    desc: 'Add client-rendered Manim scenes that show how an idea moves, step by step.',
  },
  {
    title: 'Share your perspective',
    desc: 'Submit community insights: pitfalls, lessons learned, or how you spotted the pattern.',
  },
];

export default function AboutPage() {
  return (
        <div className="mx-auto max-w-container px-6 py-12">
      <header className="mb-12 max-w-[720px]">
        <p className="font-mono text-sm text-ink-muted-48">{'// about intcp'}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
          Thought processes, not solutions.
        </h1>
        <p className="mt-3 text-[17px] leading-[1.47] text-ink-muted-80">
          intCP is a visual learning site for coding problems. Instead of dropping a finished
          solution, each walkthrough rebuilds the thinking behind it: how the problem was read,
          why an approach fits, where people usually slip, and where else the same idea applies.
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-muted-80">
          Understanding over memorization. Multiple perspectives over a single &ldquo;correct&rdquo;
          approach — read the intuition first, watch it move, then try the code yourself.
        </p>
      </header>

      <section className="mb-16" aria-labelledby="inside-heading">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
          What&rsquo;s inside
        </p>
        <h2 id="inside-heading" className="sr-only">
          What intCP offers
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {FEATURES.map((feature) => (
            <Link
              key={feature.href}
              href={feature.href}
              className="group block h-full rounded-xl no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <div className="docs-card docs-card-link h-full p-5 transition-colors group-hover:border-primary/40">
                <p className="font-mono text-xs text-ink-muted-48">{feature.eyebrow}</p>
                <h3 className="mb-2 mt-1 text-base font-semibold text-ink group-hover:text-primary">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-ink-muted-80">{feature.description}</p>
                <p className="mt-3 text-sm font-medium text-primary">
                  {feature.cta}{' '}
                  <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-y-0.5">
                    ↓
                  </span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mb-16" aria-labelledby="how-heading">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
          How a walkthrough teaches
        </p>
        <div className="docs-card p-6">
          <h2 id="how-heading" className="text-xl font-semibold text-ink">
            Every page answers five questions
          </h2>
          <ul className="mt-3 list-disc space-y-1 text-sm leading-[1.8] text-ink-muted-80 list-inside">
            <li>How did you think about this problem?</li>
            <li>Why did this approach make sense?</li>
            <li>What mistakes did you initially make?</li>
            <li>What alternative strategies did you consider?</li>
            <li>Where else does this idea apply?</li>
          </ul>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-muted-80">
            That is the pattern collections grow from: learn the idea once, in one problem, then
            recognize it again in the next.
          </p>
        </div>
      </section>

      <section className="mb-16" aria-labelledby="expanding-heading">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
          Where intCP is heading
        </p>
        <div className="docs-card p-6">
          <h2 id="expanding-heading" className="text-xl font-semibold text-ink">
            Collections is growing beyond DSA
          </h2>
          <p className="mt-3 max-w-[680px] text-[15px] leading-relaxed text-ink-muted-80">
            Problems will sit alongside dedicated subject areas inside Collections — Python,
            Data Visualisation, Operating System, Computer Network and DBMS — each with its own
            pages, in the same walkthrough style. Subject pages live inside Collections rather
            than cluttering the main menu.
          </p>
          <p className="mt-4">
            <Link
              href="/collections"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              See Collections
            </Link>
          </p>
        </div>
      </section>

      <section className="mb-16" aria-labelledby="open-source-heading">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
          Open source
        </p>
        <div className="rounded-xl border border-hairline bg-canvas-parchment px-5 py-4">
          <h2 id="open-source-heading" className="m-0 inline text-[15px] font-semibold text-ink">
            Built in the open.
          </h2>{' '}
          <p className="m-0 inline text-sm leading-relaxed text-ink-muted-80">
            intCP&rsquo;s code is public — contributions, issues, suggestions and features are
            welcomed on{' '}
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              GitHub
            </a>
            .
          </p>
        </div>

        <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
          {CONTRIBUTIONS.map((item) => (
            <div key={item.title} className="docs-card h-full p-5">
              <h3 className="mb-1.5 text-[15px] font-semibold text-ink">{item.title}</h3>
              <p className="text-[13px] leading-relaxed text-ink-muted-80">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-10" aria-labelledby="talk-heading">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
          Talk to intCP
        </p>
        <div className="docs-card p-6">
          <h2 id="talk-heading" className="text-xl font-semibold text-ink">
            Questions, corrections or ideas?
          </h2>
          <p className="mt-3 max-w-[640px] text-[15px] leading-relaxed text-ink-muted-80">
            Found a clearer way to explain a walkthrough, a missing edge case, or a subject you
            want covered next? Say so — or email directly.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/lets-talk"
              className="inline-flex items-center gap-2 rounded-pill bg-ink px-4 py-2 text-sm font-medium text-on-dark no-underline transition-opacity hover:opacity-80"
            >
              Let&rsquo;s Talk
            </Link>
            <a
              href="mailto:yashsendit@gmail.com"
              className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-canvas px-4 py-2 text-sm font-medium text-ink no-underline transition-colors hover:border-primary hover:text-primary"
            >
              yashsendit@gmail.com
            </a>
          </div>
        </div>
      </section>

      <p className="m-0 text-center text-xs leading-relaxed text-ink-muted-48">
        Built by{' '}
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-ink-muted-80 underline-offset-4 hover:text-primary hover:underline"
        >
          Yash
        </a>
        .
      </p>
    </div>
  );
}
