import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page Not Found — intCP',
  description:
    'This page does not exist or may have moved. Browse intCP coding problem walkthroughs and interactive algorithm visualizations.',
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-container px-6 py-24 text-center">
      <p className="font-mono text-sm text-ink-muted-48">{'// 404'}</p>
      <h1 className="mt-2 text-3xl font-semibold text-ink">
        This page took a wrong turn
      </h1>
      <p className="mt-3 text-[17px] leading-[1.47] text-ink-muted-80">
        The page you&apos;re looking for doesn&apos;t exist or may have moved.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/problems"
          className="inline-flex items-center rounded-pill border border-primary bg-primary px-4 py-2 text-sm font-medium text-white no-underline transition-colors hover:bg-primary-focus"
        >
          Browse problems
        </Link>
        <Link
          href="/"
          className="inline-flex items-center rounded-pill border border-hairline bg-canvas-parchment px-4 py-2 text-sm font-medium text-ink-muted-80 no-underline transition-colors hover:border-primary/50 hover:text-primary"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
