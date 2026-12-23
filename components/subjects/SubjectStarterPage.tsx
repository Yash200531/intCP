import Link from 'next/link';
import type { Subject } from '@/lib/subjects';

const GITHUB_ISSUES_URL = 'https://github.com/Yash200531/intCP/issues';

/**
 * Starter layout for subject pages under /collections (Python, OS, CN, DBMS).
 * Server-rendered and theme-token driven, so light/dark follow the site.
 * Honest by design: this is a roadmap page — lessons are not published yet,
 * and nothing here marks a topic as completed.
 */
export default function SubjectStarterPage({ subject }: { subject: Subject }) {
  return (
    <div className="mx-auto max-w-container px-6 py-12">
      <header className="mb-10 max-w-[720px]">
        <p className="text-sm text-ink-muted-80">
          <Link
            href="/collections"
            className="font-medium text-primary no-underline underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            ← Collections
          </Link>
        </p>
        <p className="mt-4 font-mono text-sm text-ink-muted-48">{subject.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">{subject.name}</h1>
        <p className="mt-2 text-[17px] leading-[1.47] text-ink">{subject.tagline}</p>
        {subject.intro.map((paragraph) => (
          <p key={paragraph.slice(0, 32)} className="mt-3 text-[15px] leading-relaxed text-ink-muted-80">
            {paragraph}
          </p>
        ))}
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-hairline bg-canvas-parchment px-4 py-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
            <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-amber-500" />
            Roadmap · lessons not published yet
          </span>
          <p className="m-0 text-sm text-ink-muted-80">
            This is the starting page for {subject.name} on intCP. The outline below is the
            order lessons will be built in — nothing here is marked complete.
          </p>
        </div>
      </header>

      <section aria-labelledby="why-heading" className="mb-12">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
          Why this subject
        </p>
        <div className="docs-card p-6">
          <h2 id="why-heading" className="text-xl font-semibold text-ink">
            {subject.whyTitle}
          </h2>
          <p className="mt-3 max-w-[680px] text-[15px] leading-relaxed text-ink-muted-80">
            {subject.whyText}
          </p>
          <h3 className="mt-6 text-[15px] font-semibold text-ink">
            By the end of this roadmap, you should be able to
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-[1.8] text-ink-muted-80 marker:text-primary">
            {subject.outcomes.map((outcome) => (
              <li key={outcome}>{outcome}</li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="roadmap-heading" className="mb-12">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
          Roadmap
        </p>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="roadmap-heading" className="text-xl font-semibold text-ink">
            The {subject.name} outline, in order
          </h2>
          <p className="text-sm text-ink-muted-48">
            {subject.topics.length} planned topics · in the order they will be taught
          </p>
        </div>
        <p className="mt-2 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          Topics build on each other, so the list is the sequence — not a menu to skim
          randomly. Each one lands as a full page here when it is ready.
        </p>

        <ol className="m-0 mt-6 list-none space-y-4 p-0">
          {subject.topics.map((topic, index) => (
            <li key={topic.title} className="docs-card p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono text-sm font-medium text-primary">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="text-[15px] font-semibold text-ink">{topic.title}</h3>
                <span className="ml-auto inline-block shrink-0 rounded border border-hairline bg-canvas-parchment px-2 py-0.5 text-xs font-medium text-ink-muted-80">
                  Planned
                </span>
              </div>
              <p className="mt-2 max-w-[680px] text-sm leading-relaxed text-ink-muted-80">
                {topic.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {topic.keyIdeas.map((idea) => (
                  <span
                    key={idea}
                    className="inline-flex items-center rounded-pill border border-hairline bg-canvas-parchment px-2.5 py-1 text-xs text-ink-muted-80"
                  >
                    {idea}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="teach-heading" className="mb-12">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
          How intCP will teach it
        </p>
        <div className="docs-card p-6">
          <h2 id="teach-heading" className="text-xl font-semibold text-ink">
            Same rhythm as the walkthroughs
          </h2>
          <p className="mt-3 max-w-[680px] text-[15px] leading-relaxed text-ink-muted-80">
            {subject.teachNote}
          </p>
          <p className="mt-4 max-w-[680px] text-sm leading-relaxed text-ink-muted-80">
            While {subject.name} lessons are being built, the pattern collections below stay
            the place for DSA practice — and new subject pages will join them from this
            Collections page, not the main menu.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/collections"
              className="inline-flex items-center gap-2 rounded-pill bg-primary px-4 py-2 text-sm font-medium text-white no-underline transition-transform hover:scale-[0.97] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
            >
              Back to Collections
            </Link>
            <Link
              href="/problems"
              className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-canvas px-4 py-2 text-sm font-medium text-ink no-underline transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              Browse walkthroughs
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="suggest-heading">
        <p className="text-xs font-mono text-ink-muted-48">{'// shape this subject'}</p>
        <h2 id="suggest-heading" className="mt-1 text-xl font-semibold text-ink">
          Want a topic covered first?
        </h2>
        <p className="mt-2 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          The roadmap is a starting order, not a locked syllabus. Suggest a topic, a better
          order, or a clearer example on GitHub.
        </p>
        <a
          href={GITHUB_ISSUES_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex text-sm font-medium text-primary no-underline underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          Suggest a {subject.name} topic on GitHub ↗
        </a>
      </section>
    </div>
  );
}
