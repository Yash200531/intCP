import type { ReactNode } from 'react';
import Link from 'next/link';
import { BookOpenText, Clapperboard, Code2 } from 'lucide-react';

interface AuthShellProps {
  eyebrow: string;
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
    icon: Code2,
    title: 'Collections beyond DSA, coming',
    text: 'Python, Data Visualisation, OS, CN and DBMS live alongside problems.',
  },
];

export default function AuthShell({ eyebrow, title, description, children }: AuthShellProps) {
  return (
    <div className="mx-auto w-full max-w-container px-4 py-10 sm:px-6 sm:py-14">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-10">
        {/* Brand panel — desktop only; mobile reads as a single centred card. */}
        <aside
          aria-hidden="true"
          className="relative hidden overflow-hidden rounded-2xl bg-surface-tile-2 p-10 text-on-dark lg:flex lg:flex-col"
        >
          <p className="font-display text-[15px] font-semibold tracking-tight">
            int<span className="text-primary-on-dark">CP</span>
          </p>
          <h2 style={{ color: 'var(--on-dark)' }} className="mt-10 font-display text-3xl font-semibold leading-tight tracking-tight text-on-dark">
            Thought processes,
            <br />
            not solutions.
          </h2>
          <ul className="mt-10 flex flex-col gap-6">
            {PERKS.map((perk) => (
              <li key={perk.title} className="flex items-center gap-4">
                <span className="site-icon-box h-11 w-11 border border-white/15 bg-white/10 text-primary-on-dark">
                  <perk.icon size={20} />
                </span>
                <div>
                  <p className="text-[15px] font-medium text-on-dark">{perk.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-body-muted">{perk.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-auto pt-10 text-sm leading-relaxed text-body-muted">
            Every walkthrough rebuilds the thinking behind a problem — statement, intuition,
            approach, dry run, complexity and code — so the pattern sticks.
          </p>
        </aside>

        <div>
          <div className="docs-card p-6 sm:p-8">
            <p className="font-mono text-xs text-ink-muted-48">{eyebrow}</p>
            <h1 className="mt-2 font-display text-[26px] font-semibold tracking-tight text-ink sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-muted-80">{description}</p>
            <div className="mt-6">{children}</div>
          </div>

          <p className="mt-4 px-2 text-center text-xs leading-relaxed text-ink-muted-48">
            Accounts aren&rsquo;t open yet — this is the finished frontend, and the sign-in
            backend is being wired next. Problems, animations and the playground need no account
            either way.{' '}
            <Link
              href="/problems"
              className="text-primary underline-offset-4 hover:text-primary-focus hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Keep exploring
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
