import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowUpRight, Home } from 'lucide-react';
import ErrorPageFrame from '@/components/pilots/ErrorPageFrame';

export const metadata: Metadata = {
  title: 'Account locked (423) — intCP',
  description:
    'This intCP account is locked after too many incorrect login attempts. Raise a request at help@intcp.online to unlock it.',
  robots: { index: false, follow: false },
};

/**
 * 423 Locked — shown when the login flow is refused because the
 * account auto-locked after 5 consecutive incorrect login attempts
 * (lib/auth-guard.ts recordSignInOutcome), on the locking attempt
 * itself and on every later attempt, even with the correct password.
 * The login form redirects ACCOUNT_LOCKED responses here; manual
 * admin blocks keep the in-form banner. Unlock stays admin-side in
 * /admin (existing Unblock).
 *
 * Layout adapted (own copy, tokens and routes) from a centered
 * giant-number error reference: huge outlined-echo number, bold
 * heading, one-line subtext, primary pill + secondary contact link,
 * small mono footer line. The pill header comes from ErrorPageFrame;
 * this screen has no footer.
 */
export default function AccountLocked423() {
  return (
    <ErrorPageFrame>
      <section
        aria-label="423 Account locked"
        className="flex w-full flex-col items-center px-4 pb-8 pt-8 text-center sm:px-6 sm:pb-10 sm:pt-10"
      >
        <p
          aria-hidden="true"
          className="relative select-none text-[7rem] font-bold leading-none tracking-tight text-[var(--a1-ink)] sm:text-[9rem] lg:text-[11rem]"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 -translate-x-[0.055em] -translate-y-[0.045em] text-transparent"
            style={{ WebkitTextStroke: '1.5px var(--a1-muted)' }}
          >
            423
          </span>
          <span className="relative">423</span>
        </p>
        <h1 className="mt-5 text-3xl font-bold tracking-tight text-[var(--a1-ink)] sm:mt-6 sm:text-4xl">
          Account locked.
        </h1>
        <p className="mt-3 max-w-[76ch] text-base leading-relaxed text-[var(--a1-muted)]">
          Too many incorrect login attempts locked this account; contact help@intcp.online to request an unlock.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
          <Link
            href="/"
            style={{ backgroundColor: 'var(--a1-ink)', color: 'var(--a1-bg)' }}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--a1-ink)] px-6 py-3 text-sm font-semibold text-[var(--a1-bg)] no-underline transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1-ring)] focus-visible:ring-offset-2"
          >
            <Home size={16} aria-hidden="true" />
            Back home
          </Link>
          <a
            href="mailto:help@intcp.online"
            style={{ color: 'var(--a1-muted)' }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--a1-muted)] underline-offset-4 transition-colors hover:text-[var(--a1-ink)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1-ring)] focus-visible:ring-offset-2"
          >
            Contact support
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
        <p className="mt-10 font-mono text-xs tracking-wide text-[var(--a1-muted)]">
          Locked · 423 · intCP auth guard
        </p>
      </section>
    </ErrorPageFrame>
  );
}
