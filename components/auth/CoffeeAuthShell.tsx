import { Suspense, type ReactNode } from 'react';
import CoffeeNextSwitchLink from './CoffeeNextSwitchLink';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { getAllProblems } from '@/lib/problems';

interface CoffeeAuthShellProps {
  title: string;
  description: string;
  /** Top-right switch to the other auth page (e.g. "Already have an account?"). */
  switchPrompt: string;
  switchHref: string;
  switchLabel: string;
  /** When true, the switch href is resolved on the client from ?next= so the page can stay static (used by /login only). */
  switchUsesNext?: boolean;
  children: ReactNode;
}

const SHOWCASE_ROWS = ['Intuition first', 'Approach, step by step', 'Dry run you can replay'];

/**
 * Bright split-panel shell for /login, /signup, /forgot-password and
 * /verify-email: an orange brand panel beside a calm form panel. All
 * artwork and copy are intCP's own. Reset/profile keep AuthShell.
 */
export default function CoffeeAuthShell({
  title,
  description,
  switchPrompt,
  switchHref,
  switchLabel,
  switchUsesNext = false,
  children,
}: CoffeeAuthShellProps) {
  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-6 sm:py-12">
      <div className="auth-enter overflow-hidden rounded-[28px] border border-hairline bg-surface-pearl shadow-[0_32px_70px_-32px_rgba(28,20,12,0.35)] lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
        {/* Brand panel — desktop only; mobile reads as one calm column. */}
        <aside className="relative hidden flex-col bg-[#c2410c] p-10 text-white lg:flex">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-black font-display text-[13px] font-bold text-white">
              iCP
            </span>
            <p className="font-display text-lg font-semibold tracking-tight">
              int<span className="text-white/70">CP</span>
            </p>
          </div>

          <h2
            style={{ color: '#ffffff' }}
            className="mt-14 font-display text-[34px] font-bold leading-[1.15] tracking-tight text-white"
          >
            Welcome to intCP
          </h2>
          <p className="mt-3 max-w-[320px] text-[15px] leading-relaxed text-white/90">
            Thought processes, not solutions — every problem rebuilt the way you would think
            through it.
          </p>

          {/* Decorative showcase stack (not interactive). */}
          <div aria-hidden="true" className="relative mx-auto mt-14 w-full max-w-[340px]">
            <div className="absolute -left-7 bottom-5 top-5 w-16 rounded-2xl bg-[#9a3412]" />
            <div className="absolute -right-7 bottom-5 top-5 w-16 rounded-2xl bg-[#e2703a]" />
            <div className="relative rounded-2xl bg-white p-6 text-black shadow-[0_24px_45px_-20px_rgba(0,0,0,0.4)]">
              <p className="font-display text-lg font-bold tracking-tight">Walkthroughs</p>
              <p className="mt-1 text-sm text-neutral-600">Every problem, rebuilt step by step</p>
              <ul className="mt-5 flex flex-col gap-2.5">
                {SHOWCASE_ROWS.map((row) => (
                  <li key={row} className="flex items-center gap-2 text-sm text-neutral-800">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#c2410c] text-white">
                      <Check size={12} strokeWidth={3} aria-hidden="true" />
                    </span>
                    {row}
                  </li>
                ))}
              </ul>
              <span className="mt-6 inline-flex h-9 items-center rounded-pill bg-[#c2410c] px-4 text-sm font-semibold text-white">
                Join free
              </span>
            </div>
          </div>

          <p className="mt-auto pt-14 text-sm leading-relaxed text-white/90">
            {`${getAllProblems().length} walkthroughs · step animations · saved problems · playground for members`}
          </p>
        </aside>

        {/* Form panel */}
        <div className="relative px-6 py-8 sm:px-10 sm:py-10">
          <div className="flex items-center justify-between gap-4 lg:justify-end">
            {/* Brand row — visible below lg where the orange panel is hidden. */}
            <div className="flex items-center gap-2.5 lg:hidden">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#c2410c] font-display text-[13px] font-bold text-white">
                iCP
              </span>
              <p className="font-display text-lg font-semibold tracking-tight text-ink">
                int<span className="text-primary">CP</span>
              </p>
            </div>
            {switchUsesNext ? (
              <Suspense
                fallback={
                  <p className="text-sm text-ink-muted-80">
                    {switchPrompt}{' '}
                    <Link
                      href={switchHref}
                      className="font-semibold text-ink underline underline-offset-4 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      {switchLabel}
                    </Link>
                  </p>
                }
              >
                <CoffeeNextSwitchLink
                  prompt={switchPrompt}
                  label={switchLabel}
                  defaultHref={switchHref}
                />
              </Suspense>
            ) : (
              <p className="text-sm text-ink-muted-80">
                {switchPrompt}{' '}
                <Link
                  href={switchHref}
                  className="font-semibold text-ink underline underline-offset-4 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {switchLabel}
                </Link>
              </p>
            )}
          </div>

          <div className="mx-auto mt-10 w-full max-w-[420px] sm:mt-14">
            <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-ink">
              {title}
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-ink-muted-80">{description}</p>
            <div className="mt-8">{children}</div>
          </div>

          <p className="mx-auto mt-10 max-w-[420px] text-center text-xs leading-relaxed text-ink-muted-48">
            Problems and animations need no account — signing in adds saved problems, the
            playground and your progress across devices.{' '}
            <Link
              href="/problems"
              className="font-medium text-primary underline-offset-4 hover:text-primary-focus hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Keep exploring
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
