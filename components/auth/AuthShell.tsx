import type { ReactNode } from 'react';
import Link from 'next/link';
import { BookOpenText, Clapperboard, Compass } from 'lucide-react';

interface AuthShellProps {
  eyebrow?: string;
  title: string;
  description: string;
  children: ReactNode;
}

const PERKS = [
  {
    icon: BookOpenText,
    title: 'Your walkthroughs, picked up anywhere',
    text: 'Start an intuition on your phone, finish the dry run on your laptop.',
  },
  {
    icon: Clapperboard,
    title: 'Animations and playground in one place',
    text: 'Watch a scene move, then run the Java yourself in the browser.',
  },
  {
    icon: Compass,
    title: 'One pattern at a time',
    text: 'Statement, intuition, approach, dry run, complexity and code — so the pattern sticks.',
  },
];

const PANEL_CHIPS = ['Walkthroughs', 'Manim animations', 'Playground', 'Collections'];

export default function AuthShell({ eyebrow, title, description, children }: AuthShellProps) {
  return (
    <div className="mx-auto w-full max-w-container px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-12">
        {/* Brand panel — desktop only; mobile/tablet read as a single centred card. */}
        <aside
          aria-hidden="true"
          className="auth-enter relative hidden min-h-[580px] overflow-hidden rounded-3xl bg-surface-tile-2 p-10 text-on-dark lg:flex lg:flex-col lg:sticky lg:top-24"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(255,250,243,0.13) 1px, transparent 1px), linear-gradient(165deg, var(--surface-tile-3), var(--surface-tile-2) 55%, var(--surface-black))',
            backgroundSize: '22px 22px, 100% 100%',
          }}
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary font-display text-[13px] font-bold text-white shadow-[0_8px_20px_-8px_rgba(194,65,12,0.8)]">
              iCP
            </span>
            <p className="font-display text-lg font-semibold tracking-tight">
              int<span className="text-primary-on-dark">CP</span>
            </p>
          </div>
          <h2
            style={{ color: 'var(--on-dark)' }}
            className="mt-12 font-display text-[34px] font-semibold leading-[1.15] tracking-tight text-on-dark"
          >
            Thought processes,
            <br />
            not solutions.
          </h2>
          <ul className="mt-10 flex flex-col gap-6">
            {PERKS.map((perk) => (
              <li key={perk.title} className="flex items-center gap-4">
                <span className="site-icon-box h-11 w-11 shrink-0 border border-white/15 bg-white/10 text-primary-on-dark">
                  <perk.icon size={20} />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-on-dark">{perk.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-body-muted">{perk.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-12">
            <ul className="flex flex-wrap gap-2">
              {PANEL_CHIPS.map((chip) => (
                <li
                  key={chip}
                  className="inline-flex h-8 items-center rounded-pill border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-body-muted"
                >
                  {chip}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm leading-relaxed text-body-muted">
              Every walkthrough rebuilds the thinking behind a problem — so the pattern sticks,
              on any device.
            </p>
          </div>
        </aside>

        <div className="auth-enter mx-auto w-full max-w-[440px] lg:mx-0" style={{ animationDelay: '70ms' }}>
          <div
            className="docs-card p-6 sm:p-8"
            style={{ boxShadow: '0 28px 60px -28px rgba(28,20,12,0.28)' }}
          >
            {/* Brand row — visible below lg where the side panel is hidden. */}
            <div className="mb-6 flex items-center gap-2.5 lg:hidden">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary font-display text-[13px] font-bold text-white shadow-[0_8px_20px_-8px_rgba(194,65,12,0.8)]">
                iCP
              </span>
              <p className="font-display text-lg font-semibold tracking-tight text-ink">
                int<span className="text-primary">CP</span>
              </p>
            </div>
            {eyebrow ? <p className="font-mono text-xs font-medium tracking-wide text-primary">{eyebrow}</p> : null}
            <h1 className="mt-2 font-display text-[28px] font-semibold leading-tight tracking-tight text-ink sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-muted-80">{description}</p>
            <div className="mt-7">{children}</div>
          </div>

          <p className="mx-auto mt-5 max-w-[420px] px-2 text-center text-xs leading-relaxed text-ink-muted-48">
            Problems and animations need no account — signing in adds saved problems, the playground
            and your progress across devices.{' '}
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
