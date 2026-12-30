import Link from 'next/link';
import type { Metadata } from 'next';
import ErrorPageFrame from '@/components/pilots/ErrorPageFrame';

export const metadata: Metadata = {
  title: 'Access denied — intCP',
  description: 'You do not have permission to access this resource on intCP.',
  robots: { index: false, follow: false },
};

function OrbitVisual() {
  return (
    <svg viewBox="0 0 170 110" className="h-auto w-full" fill="none" aria-hidden="true" focusable="false">
      <circle cx="85" cy="55" r="23" stroke="currentColor" strokeWidth="1.5" />
      <ellipse cx="85" cy="55" rx="68" ry="19" stroke="currentColor" strokeWidth="1.5" transform="rotate(-18 85 55)" />
      <circle cx="138" cy="36" r="4" fill="currentColor" className="text-primary" stroke="none" />
    </svg>
  );
}

function RingVisual() {
  return (
    <svg viewBox="0 0 110 80" className="h-auto w-full" fill="none" aria-hidden="true" focusable="false">
      <circle cx="55" cy="40" r="21" stroke="currentColor" strokeWidth="1.5" />
      <ellipse cx="55" cy="40" rx="46" ry="13" stroke="currentColor" strokeWidth="1.5" transform="rotate(-16 55 40)" />
      <circle cx="22" cy="58" r="3.5" fill="currentColor" className="text-primary" stroke="none" />
    </svg>
  );
}

export default function Forbidden() {
  return (
    <ErrorPageFrame>
    <div className="relative mx-auto w-full max-w-container overflow-hidden px-6 py-20 sm:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute left-[1%] top-[14%] hidden w-40 text-ink-muted-48 opacity-50 md:block">
          <OrbitVisual />
        </div>
        <div className="absolute right-[2%] top-[56%] hidden w-28 text-ink-muted-48 opacity-50 md:block">
          <RingVisual />
        </div>
      </div>

      <div className="relative flex flex-col items-center text-center">
        <p
          className="text-[5.5rem] font-bold leading-none tracking-tight text-transparent sm:text-[8.5rem]"
          style={{ WebkitTextStroke: '2px var(--ink)' }}
        >
          403
        </p>
        <h1 className="mt-7 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Access Denied!</h1>
        <p className="mt-3 max-w-[34ch] text-base leading-relaxed text-ink-muted-80 sm:max-w-none sm:text-lg">
          You don&apos;t have permission to access this resource.
        </p>
        <p className="mt-5 text-sm text-ink-muted-48">Error 403</p>
        <Link
          href="/"
          className="mt-10 inline-flex min-h-11 items-center justify-center rounded-pill border border-primary bg-transparent px-7 py-3 text-sm font-semibold uppercase tracking-[0.14em] text-primary no-underline transition-colors hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--canvas)]"
        >
          GO HOME
        </Link>
      </div>
    </div>
    </ErrorPageFrame>
  );
}
