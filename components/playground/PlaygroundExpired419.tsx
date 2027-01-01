import Link from 'next/link';
import { ArrowRight, Home } from 'lucide-react';
import ErrorPageFrame from '@/components/pilots/ErrorPageFrame';

/**
 * 419 Page Expired — shown when a signed-in user opens /playground
 * directly (typed URL, bookmark, new tab) or with a missing, expired
 * or tampered entry pass. The only way in is the Playground entry in
 * /yours, which mints a fresh signed pass. Guests never see this —
 * they get the login redirect in app/playground/page.tsx.
 *
 * Layout adapted (own copy, tokens and routes) from a terminal-style
 * error reference: headline column with pill actions beside a dark
 * terminal card. The pill header comes from ErrorPageFrame; this
 * screen has no footer. Gate behaviour is unchanged — only the
 * presentation here moved.
 */

const NEAREST_ROUTES = [
  { href: '/yours', label: '/yours', note: 'tap Playground for a fresh pass' },
  { href: '/', label: '/', note: 'intCP home' },
  { href: '/problems', label: '/problems', note: 'browse the walkthroughs' },
  { href: '/studio', label: '/studio', note: 'animate your own scenes' },
];

export default function PlaygroundExpired419() {
  return (
    <ErrorPageFrame>
      <section
        aria-label="419 Page Expired"
        className="w-full px-4 pb-20 pt-28 sm:px-6 sm:pt-32"
      >
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div className="min-w-0">
            <p className="font-mono text-xs tracking-[0.18em] text-[var(--a1-muted)]">
              {'// 419 · PAGE EXPIRED'}
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-[1.05] tracking-tight text-[var(--a1-ink)] sm:text-5xl">
              This playground
              <span className="block">entry has expired.</span>
            </h1>
            <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-[var(--a1-muted)]">
              Direct links do not open the playground — not typed,
              bookmarked, or opened in a new tab. Sign in, head to
              Yours, and tap Playground to mint a fresh pass.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/yours"
                style={{ backgroundColor: '#f5f4f1', color: '#141310' }}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#f5f4f1] px-6 py-3 text-sm font-semibold text-[#141310] ring-1 ring-black/10 no-underline transition-opacity hover:opacity-85"
              >
                Go to Yours
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--a1-line)] bg-transparent px-6 py-3 text-sm font-semibold text-[var(--a1-ink)] no-underline transition-colors hover:border-[var(--a1-muted)]"
              >
                <Home size={16} aria-hidden="true" />
                Back home
              </Link>
            </div>
          </div>

          <div className="min-w-0 overflow-hidden rounded-2xl bg-[#0e0f12] text-[#e8e6e1] shadow-[var(--a1-shadow)] ring-1 ring-black/40">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-5">
              <span className="flex gap-1.5" aria-hidden="true">
                <span className="block h-2.5 w-2.5 rounded-full bg-white/25" />
                <span className="block h-2.5 w-2.5 rounded-full bg-white/25" />
                <span className="block h-2.5 w-2.5 rounded-full bg-white/25" />
              </span>
              <span className="font-mono text-xs text-white/50">
                intcp: playground-entry
              </span>
              <span className="font-mono text-xs text-white/35">bash</span>
            </div>
            <div className="px-5 py-5 font-mono text-[13px] leading-relaxed sm:px-6 sm:py-6">
              <p className="break-all">
                <span className="text-white/40">$ </span>
                curl -I https://intcp.online/playground
              </p>
              <p className="mt-3">
                HTTP/2 <span className="font-bold text-[var(--a1-accent)]">419</span>
              </p>
              <p className="text-white/55">content-type: text/html; charset=utf-8</p>
              <p className="text-white/55">cache-control: no-store</p>
              <p className="text-white/55">x-intcp-gate: entry-expired</p>
              <p aria-hidden="true" className="py-3 text-7xl font-bold leading-none tracking-tight text-[var(--a1-accent)] sm:text-8xl">
                419
              </p>
              <p className="text-white/45">entry expired, nearest live routes:</p>
              <ul className="mt-1 space-y-1">
                {NEAREST_ROUTES.map((route) => (
                  <li key={route.href}>
                    <Link
                      href={route.href}
                      className="text-white/75 no-underline transition-colors hover:text-white hover:underline hover:underline-offset-4"
                    >
                      {'→ '}{route.label}
                      <span className="text-white/40"> — {route.note}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-white/85">
                <span className="text-white/40">$ </span>
                <span aria-hidden="true" className="inline-block h-4 w-2 translate-y-0.5 bg-white/85 motion-safe:animate-pulse" />
                <span className="sr-only">prompt</span>
              </p>
            </div>
          </div>
        </div>
      </section>
    </ErrorPageFrame>
  );
}
