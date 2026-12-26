import Link from 'next/link';
import type { Metadata } from 'next';
import { getAllProblems } from '@/lib/problems';
import { COLLECTIONS } from '@/lib/collections';
import { MANIM_ANIMATIONS } from '@/lib/manim';

export const metadata: Metadata = {
  title: 'Page not found — intCP',
  description:
    'This page does not exist or may have moved. Browse intCP coding problem walkthroughs and interactive algorithm visualizations.',
};

function TargetVisual() {
  return (
    <svg viewBox="0 0 160 160" className="h-full w-auto max-w-full" fill="none" aria-hidden="true" focusable="false">
      <circle cx="80" cy="80" r="62" stroke="currentColor" strokeWidth="1.5" className="text-ink-muted-48 opacity-30" />
      <circle cx="80" cy="80" r="48" stroke="currentColor" strokeWidth="1.5" className="text-ink-muted-48 opacity-50" />
      <circle cx="80" cy="80" r="34" stroke="currentColor" strokeWidth="2" className="text-primary opacity-70" />
      <circle cx="80" cy="80" r="21" stroke="currentColor" strokeWidth="1.5" className="text-ink-muted-48 opacity-70" />
      <circle cx="80" cy="80" r="9" fill="currentColor" className="text-primary" />
    </svg>
  );
}

function WavesVisual() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-auto max-w-full" fill="none" aria-hidden="true" focusable="false">
      <path d="M8 26 C40 6 70 46 100 26 S160 6 192 26" stroke="currentColor" strokeWidth="1.5" className="text-ink-muted-48 opacity-35" />
      <path d="M8 60 C40 40 70 80 100 60 S160 40 192 60" stroke="currentColor" strokeWidth="1.5" className="text-ink-muted-48 opacity-55" />
      <path d="M8 94 C40 74 70 114 100 94 S160 74 192 94" stroke="currentColor" strokeWidth="2.5" className="text-primary" />
    </svg>
  );
}

function StepsVisual() {
  return (
    <svg viewBox="0 0 200 140" className="h-full w-auto max-w-full" fill="none" aria-hidden="true" focusable="false">
      <rect x="24" y="96" width="28" height="28" stroke="currentColor" strokeWidth="1.5" className="text-ink-muted-48 opacity-45" />
      <rect x="64" y="66" width="28" height="28" stroke="currentColor" strokeWidth="1.5" className="text-ink-muted-48 opacity-70" />
      <rect x="104" y="36" width="30" height="30" fill="currentColor" className="text-primary" />
      <circle cx="164" cy="28" r="16" stroke="currentColor" strokeWidth="2" className="text-primary" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M7 17L17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

export default function NotFound() {
  const destinations = [
    {
      href: '/problems',
      name: 'Problems',
      count: getAllProblems().length,
      countLabel: 'walkthroughs',
      description: 'Step-by-step walkthroughs, approaches and dry runs.',
      Visual: TargetVisual,
    },
    {
      href: '/collections',
      name: 'Collections',
      count: COLLECTIONS.length,
      countLabel: 'collections',
      description: 'Learn one pattern at a time, then spot it again.',
      Visual: WavesVisual,
    },
    {
      href: '/manim',
      name: 'Manim',
      count: MANIM_ANIMATIONS.length,
      countLabel: 'animations',
      description: 'Watch the intuition move, rendered in your browser.',
      Visual: StepsVisual,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-container px-6 py-16 sm:py-20 lg:py-24">
      <p className="text-4xl font-semibold tracking-tight text-ink-muted-48 sm:text-5xl">Oops!</p>
      <h1 className="mt-3 max-w-[16ch] text-[2.75rem] font-semibold leading-[1.05] tracking-tight text-ink sm:max-w-none sm:text-6xl lg:text-7xl">
        That page doesn&apos;t seem to exist.
      </h1>
      <p className="mt-5 text-sm text-ink-muted-48">Error 404</p>

      <div className="mt-9">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-pill bg-primary px-6 py-3 text-base font-medium text-white no-underline transition-colors hover:bg-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--canvas)]"
        >
          Go to homepage
        </Link>
      </div>

      <nav aria-label="Popular on intCP" className="mt-16 sm:mt-20">
        <div className="grid gap-4 sm:gap-5 md:grid-cols-3">
          {destinations.map(({ href, name, count, countLabel, description, Visual }) => (
            <Link
              key={href}
              href={href}
              className="docs-card docs-card-link group flex h-full flex-col p-6 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--canvas)] sm:p-7"
            >
              <div className="flex h-40 items-center justify-center sm:h-44" aria-hidden="true">
                <Visual />
              </div>
              <div className="mt-2 flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-lg font-semibold text-ink">
                    {name}{' '}
                    <span className="text-sm font-normal text-ink-muted-48">
                      {count} {countLabel}
                    </span>
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted-80">{description}</p>
                </div>
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-canvas text-ink transition-colors group-hover:border-primary/50 group-hover:text-primary motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
                >
                  <ArrowIcon />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
