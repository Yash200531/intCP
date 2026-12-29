'use client';

/* /test1 pilot — Arclight-style page mapped to intCP. */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Clapperboard,
  Hash,
  Mail,
  Menu,
  Moon,
  Palette,
  Plus,
  Sun,
} from 'lucide-react';
import { useSession } from '@/components/auth/useSession';
import { authClient } from '@/lib/auth-client';
import {
  ACCENTS,
  Avatar,
  COMPARE_GROUPS,
  FAQS,
  LogoMark,
  MARQUEE_ROWS,
  QUOTE_LINES,
  type AccentId,
  type PilotCollection,
  type PilotProblem,
  type SearchProblem,
} from './pilotData';
import {
  GateSwitches,
  LockPatternWidget,
  ManimStage,
  OpenWalkthroughWidget,
  OrganizeWidget,
  SearchDemo,
  WorkspaceMock,
} from './widgets';

type Props = {
  picks: PilotProblem[];
  collections: PilotCollection[];
  searchIndex: SearchProblem[];
  walkthroughCount: number;
  animationCount: number;
  solvedCount: number;
  featuredManimTitle: string;
};

/* /test1-only pill trial: screenshot labels exactly. The intCP logo is
   Home (/test1, active here); the other pilot links stay inactive/orange.
   Yours (/yours1) is appended signed-in only below. */
const PILOT_LINKS = [
  { label: 'Scenes', href: '/manim1' },
  { label: 'Problems pilot', href: '/problem1' },
  { label: 'Collections pilot', href: '/collection1' },
];

function avatarInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function Field({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`a1-field ${className}`}>
      <div className="a1-field-grid" aria-hidden="true" />
      <div className="a1-blob a1-blob-a" aria-hidden="true" />
      <div className="a1-blob a1-blob-b" aria-hidden="true" />
      {children}
    </div>
  );
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function ArclightPilot({
  picks,
  collections,
  searchIndex,
  walkthroughCount,
  animationCount,
  solvedCount,
  featuredManimTitle,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [dark, setDark] = useState(false);
  const [accent, setAccent] = useState<AccentId>('ember');
  const [accentOpen, setAccentOpen] = useState(false);
  const [activePick, setActivePick] = useState(0);
  const [accessView, setAccessView] = useState<'guest' | 'member'>('member');
  const [faqOpen, setFaqOpen] = useState(0);
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  /* Pill dropdowns close on Escape or a press outside their wrap. */
  useEffect(() => {
    if (!profileOpen && !mobileMenuOpen) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (profileOpen && profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileOpen(false);
      }
      if (mobileMenuOpen && mobileMenuRef.current && !mobileMenuRef.current.contains(target)) {
        setMobileMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [profileOpen, mobileMenuOpen]);

  /* Scroll reveals + animated counters */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const revealEls = root.querySelectorAll('[data-reveal]');
    const revealIO = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('a1-in');
            revealIO.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    revealEls.forEach((el) => revealIO.observe(el));

    const counterIO = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          counterIO.unobserve(e.target);
          const el = e.target as HTMLElement;
          const target = Number(el.dataset.count || 0);
          const start = performance.now();
          const tick = (now: number) => {
            const t = Math.min((now - start) / 1300, 1);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = Math.round(target * eased).toLocaleString('en-US');
            if (t < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.4 },
    );
    root.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => counterIO.observe(el));
    return () => {
      revealIO.disconnect();
      counterIO.disconnect();
    };
  }, []);

  const isAuthenticated = session.status === 'authenticated' && session.user !== null;
  const profileHandle = isAuthenticated
    ? session.user.displayUsername || session.user.username
    : '';
  const profileHref = profileHandle ? `/@${encodeURIComponent(profileHandle)}` : '/profile';
  const pillLinks = isAuthenticated
    ? [...PILOT_LINKS, { label: 'Yours', href: '/yours1' }]
    : PILOT_LINKS;

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setProfileOpen(false);
    try {
      const { error } = await authClient.signOut();
      if (error) return;
      if (
        pathname?.startsWith('/profile') ||
        pathname?.startsWith('/@') ||
        pathname?.startsWith('/yours') ||
        pathname?.startsWith('/playground')
      ) {
        router.replace('/test1');
      }
      router.refresh();
    } catch {
      // Leave the session state untouched if the request fails.
    } finally {
      setSigningOut(false);
    }
  }

  const hashMaps = collections.find((c) => c.id === 'hash-maps-counting') ?? collections[0];

  return (
    <div ref={rootRef} className="a1-root" data-accent={accent} data-theme={dark ? 'dark' : 'light'}>
      {/* FLOATING PILL NAV — /test1 trial only. The old upper header is
          not rendered on /test1 (see app/layout + SiteChrome), so this
          black pill is the only header here. Announcements stay out of
          this trial pill to match the screenshot; the live announcement
          component is untouched on live pages. */}
      <div className="a1-nav-shell a1-nav-shell--test1-pill">
        <header className="a1-nav a1-nav--test1-pill">
          <Link href="/test1" className="a1-brand a1-test1-pill-brand" aria-label="intCP home" aria-current="page">
            <LogoMark /> intCP
          </Link>
          <nav className="a1-nav-links a1-test1-pill-links" aria-label="Pilots">
            {pillLinks.map((item) => (
              <Link key={item.href} href={item.href} className="a1-nav-link a1-test1-pill-link">
                {item.label}
              </Link>
            ))}
          </nav>
          {session.status === 'unauthenticated' ? (
            <>
              <Link href="/login" className="a1-nav-login a1-test1-pill-login">Log in</Link>
              <Link href="/signup" className="a1-nav-cta a1-test1-pill-cta">Get started</Link>
            </>
          ) : isAuthenticated ? (
            <div className="a1-test1-pill-menuwrap" ref={profileMenuRef}>
              <button
                type="button"
                className="a1-test1-pill-profile"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label="Your profile menu"
                onClick={() => { setProfileOpen((v) => !v); setMobileMenuOpen(false); }}
              >
                <span aria-hidden="true" className="a1-test1-pill-avatar">
                  {avatarInitials(session.user.name)}
                </span>
                <span className="a1-test1-pill-profile-name">{session.user.name}</span>
                <ChevronDown size={15} aria-hidden="true" />
              </button>
              {profileOpen && (
                <div className="a1-test1-pill-dropdown" role="menu" aria-label="Profile">
                  <Link href={profileHref} role="menuitem" className="a1-test1-pill-dropdown-item" onClick={() => setProfileOpen(false)}>
                    Profile
                  </Link>
                  <Link href="/yours1" role="menuitem" className="a1-test1-pill-dropdown-item" onClick={() => setProfileOpen(false)}>
                    Yours
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    className="a1-test1-pill-dropdown-item"
                    disabled={signingOut}
                    onClick={handleSignOut}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <span aria-hidden="true" className="a1-test1-pill-auth-loading" />
          )}
          <div className="a1-test1-pill-menuwrap a1-test1-pill-mobilewrap" ref={mobileMenuRef}>
            <button
              type="button"
              className="a1-test1-pill-mobilebtn"
              aria-haspopup="menu"
              aria-expanded={mobileMenuOpen}
              aria-label="Pilot menu"
              onClick={() => { setMobileMenuOpen((v) => !v); setProfileOpen(false); }}
            >
              <Menu size={19} aria-hidden="true" />
            </button>
            {mobileMenuOpen && (
              <nav className="a1-test1-pill-dropdown a1-test1-pill-mobilemenu" aria-label="Pilots menu">
                {pillLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="a1-test1-pill-dropdown-item a1-test1-pill-mobilelink"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                ))}
                {!isAuthenticated && session.status === 'unauthenticated' && (
                  <>
                    <Link href="/login" className="a1-test1-pill-dropdown-item a1-test1-pill-mobilelink" onClick={() => setMobileMenuOpen(false)}>
                      Log in
                    </Link>
                    <Link href="/signup" className="a1-test1-pill-dropdown-item a1-test1-pill-mobilelink" onClick={() => setMobileMenuOpen(false)}>
                      Get started
                    </Link>
                  </>
                )}
              </nav>
            )}
          </div>
        </header>
      </div>

      {/* HERO */}
      <div className="a1-hero-outer">
        <Field>
          <div className="a1-hero-inner">
            <Link href="/manim" className="a1-eyebrow a1-appear">
              <span className="a1-eyebrow-new">New</span> Manim scenes, drawn live in your browser
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <h1 className="a1-h1 a1-appear" style={{ animationDelay: '90ms' }}>
              Practice moves faster when every problem lives in one place
            </h1>
            <p className="a1-hero-sub a1-appear" style={{ animationDelay: '180ms' }}>
              intCP brings walkthroughs, Manim scenes and pattern collections into one workspace,
              so the idea lands before the code — and nothing gets memorised.
            </p>
            <div className="a1-appear" style={{ animationDelay: '270ms', marginTop: 32, display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Link href="/problems" className="a1-btn a1-btn-white">
                Start solving <ArrowRight size={17} className="a1-btn-arrow" aria-hidden="true" />
              </Link>
              <Link href="/manim" className="a1-btn a1-btn-ghost">
                See a Manim scene
              </Link>
            </div>
          </div>
          <div className="a1-mock-shell a1-appear" style={{ animationDelay: '360ms' }}>
            <WorkspaceMock picks={picks} collections={collections} walkthroughCount={walkthroughCount} active={activePick} onSelect={setActivePick} />
          </div>
        </Field>
      </div>

      {/* COLLECTIONS STRIP */}
      <div className="a1-logos" aria-label="intCP pattern collections">
        {collections.slice(0, 6).map((c) => (
          <Link key={c.id} href="/collections" className="a1-logo-item">
            <span
              aria-hidden="true"
              style={{
                width: 26, height: 26, borderRadius: 8, border: '1px solid var(--a1-line)',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700, background: 'var(--a1-surface)',
              }}
            >
              {c.name.replace('&', '').trim()[0]}
            </span>
            {c.name}
          </Link>
        ))}
      </div>

      {/* FEATURES */}
      <section id="features" className="a1-section a1-wrap" style={{ scrollMarginTop: 84 }}>
        <div className="a1-center" data-reveal>
          <h2 className="a1-h2">Built for problems that lead somewhere</h2>
          <p className="a1-sub" style={{ margin: '20px auto 0', maxWidth: 640 }}>
            Walkthroughs, Manim scenes and search work together, so context stays attached to the thinking it belongs to.
          </p>
        </div>

        <div className="a1-feat-grid-2">
          <article className="a1-feat-card" data-reveal>
            <div className="a1-feat-mock">
              {collections.slice(0, 5).map((c, i) => (
                <Link key={c.id} href="/collections" className="a1-list-row" aria-label={`${c.name} collection`}>
                  <span className="a1-list-ic"><Hash size={16} aria-hidden="true" /></span>
                  <span style={{ minWidth: 0 }}>
                    <strong>{c.name}</strong>
                    <small>{c.description}</small>
                  </span>
                  <span className="a1-list-meta">
                    <span className="a1-list-time">{c.count} walkthroughs</span>
                    {(i === 0 || i === 3) && <span className="a1-badge">{c.count}</span>}
                  </span>
                </Link>
              ))}
            </div>
            <div className="a1-feat-body">
              <h3>A collection for every pattern</h3>
              <p>Give each pattern its own shelf, so revising reaches the idea you need — and nobody else’s noise.</p>
            </div>
          </article>

          <article className="a1-feat-card" data-reveal style={{ transitionDelay: '80ms' }}>
            <div className="a1-feat-mock">
              <div className="a1-bubble-row">
                <span className="a1-avatar" style={{ width: 30, height: 30, border: 0 }} aria-hidden="true">PS</span>
                <div className="a1-bubble"><strong>Problem statement</strong>What must the code guarantee on every input?</div>
              </div>
              <div className="a1-bubble-row">
                <span className="a1-avatar" style={{ width: 30, height: 30, border: 0, marginLeft: 34 }} aria-hidden="true">DR</span>
                <div className="a1-bubble"><strong>Dry run</strong>Trace the example by hand before touching the editor.</div>
              </div>
              <div className="a1-bubble-row">
                <span className="a1-avatar" style={{ width: 30, height: 30, border: 0, marginLeft: 68 }} aria-hidden="true">AP</span>
                <div className="a1-bubble"><strong>Approach</strong>One pass, a hash map, and the complement does the asking.</div>
              </div>
              <div className="a1-decided-pill" style={{ marginLeft: 34 }}>
                <Check size={14} aria-hidden="true" /> Pattern locked
              </div>
            </div>
            <div className="a1-feat-body">
              <h3>Steps that stay in order</h3>
              <p>Statement, dry run, approach, code — each step stays attached to the one that started it, and the pattern gets named at the end.</p>
            </div>
          </article>
        </div>

        <div className="a1-feat-grid-3">
          <article className="a1-feat-card" data-reveal>
            <div className="a1-feat-mock">
              <SearchDemo index={searchIndex} />
            </div>
            <div className="a1-feat-body">
              <h3>Find it in seconds</h3>
              <p>Search problems, patterns and tags across every walkthrough — try it, it is live.</p>
            </div>
          </article>

          <article className="a1-feat-card" data-reveal style={{ transitionDelay: '80ms' }}>
            <div className="a1-feat-mock" style={{ padding: 2 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px 4px' }}>
                <span className="a1-list-ic" style={{ background: 'var(--a1-accent-soft)', color: 'var(--a1-accent-ink)' }}>
                  <Clapperboard size={16} aria-hidden="true" />
                </span>
                <span>
                  <strong style={{ display: 'block', fontSize: 14 }}>Manim in {featuredManimTitle}</strong>
                  <small style={{ color: 'var(--a1-muted)', fontSize: 12.5 }}>Drawn live · no video files</small>
                </span>
              </div>
              <ManimStage title={featuredManimTitle} />
            </div>
            <div className="a1-feat-body">
              <h3>Watch it move in Manim</h3>
              <p>Short scenes render live in your browser on every walkthrough — press play on the preview.</p>
            </div>
          </article>

          <article className="a1-feat-card" data-reveal style={{ transitionDelay: '160ms' }}>
            <div className="a1-feat-mock">
              <GateSwitches />
            </div>
            <div className="a1-feat-body">
              <h3>Private by default</h3>
              <p>Spoiler rules and guest gates are set before the first click — flip a switch and see the shape of it.</p>
            </div>
          </article>
        </div>
      </section>

      {/* WORKFLOW */}
      <section id="workflow" className="a1-wrap" style={{ paddingBottom: 'clamp(72px, 10vw, 128px)', scrollMarginTop: 84 }}>
        <div className="a1-center" data-reveal>
          <h2 className="a1-h2">Up and running in one sitting</h2>
          <p className="a1-sub" style={{ margin: '20px auto 0', maxWidth: 620 }}>
            There is no setup project to plan. Open a problem, follow the steps, and lock the pattern the same day.
          </p>
        </div>

        <div style={{ marginTop: 56 }}>
          <article className="a1-step" data-reveal style={{ zIndex: 1 }}>
            <div>
              <span className="a1-step-num">01</span>
              <h3>Start with a problem</h3>
              <p className="a1-step-sub">Pick by pattern, number or tag. Everyone lands on the same walkthrough, guest or member.</p>
              <ul className="a1-check-list">
                <li><Check size={17} aria-hidden="true" /> Read the trap doors before the code</li>
                <li><Check size={17} aria-hidden="true" /> No account needed to browse</li>
                <li><Check size={17} aria-hidden="true" /> Java and C++ side by side</li>
              </ul>
            </div>
            <div className="a1-step-widget-wrap">
              <OpenWalkthroughWidget pick={picks[0]} walkthroughCount={walkthroughCount} />
            </div>
          </article>

          <article className="a1-step" data-reveal style={{ zIndex: 2 }}>
            <div>
              <span className="a1-step-num">02</span>
              <h3>Organize around the pattern</h3>
              <p className="a1-step-sub">Collections group problems by the idea they teach. Pin the ones you are revising.</p>
              <ul className="a1-check-list">
                <li><Check size={17} aria-hidden="true" /> Group by collection, not by contest</li>
                <li><Check size={17} aria-hidden="true" /> Pin what matters where you look</li>
                <li><Check size={17} aria-hidden="true" /> Save problems from your account</li>
              </ul>
            </div>
            <div className="a1-step-widget-wrap">
              <OrganizeWidget collections={collections} />
            </div>
          </article>

          <article className="a1-step" data-reveal style={{ zIndex: 3 }}>
            <div>
              <span className="a1-step-num">03</span>
              <h3>Lock the pattern and move on</h3>
              <p className="a1-step-sub">Finish by naming the pattern. One small checklist records what you actually learned.</p>
              <ul className="a1-check-list">
                <li><Check size={17} aria-hidden="true" /> Every pattern note is searchable later</li>
                <li><Check size={17} aria-hidden="true" /> Revisions remind you before it fades</li>
                <li><Check size={17} aria-hidden="true" /> Anyone can catch up in seconds</li>
              </ul>
            </div>
            <div className="a1-step-widget-wrap">
              <LockPatternWidget patternName={hashMaps.name} />
            </div>
          </article>
        </div>
      </section>

      {/* MARQUEE */}
      <section id="integrations" className="a1-wrap" style={{ scrollMarginTop: 84 }}>
        <div className="a1-center" data-reveal>
          <h2 className="a1-h2">Connects to the practice you already use</h2>
          <p className="a1-sub" style={{ margin: '20px auto 0', maxWidth: 620 }}>
            Bring Java, C++ and Manim into the walkthrough where the thinking happens. Everything renders on the page — nothing to install.
          </p>
        </div>
        <div className="a1-marquee" data-reveal aria-label="Everything inside intCP walkthroughs">
          {MARQUEE_ROWS.map((row, ri) => (
            <div key={ri} style={{ overflow: 'hidden' }}>
              <div className={`a1-marquee-track${ri === 1 ? ' a1-rev' : ''}`}>
                {[0, 1].map((copy) => (
                  <span key={copy} style={{ display: 'flex', gap: 12 }} aria-hidden={copy === 1}>
                    {row.map((item) => (
                      <span key={`${copy}-${item.label}`} className="a1-chip-lg">
                        <span className="a1-chip-ic"><item.icon size={16} aria-hidden="true" /></span>
                        {item.label}
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="a1-center" style={{ marginTop: 34 }} data-reveal>
          <Link href="/collections" className="a1-text-link">
            See every collection <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* DARK STATS */}
      <section className="a1-wrap" style={{ paddingTop: 'clamp(72px, 10vw, 128px)' }}>
        <div className="a1-stats-panel" data-reveal>
          <div>
            <h2 className="a1-h2">The practice, by the numbers</h2>
            <p className="a1-sub">
              Live counts from intCP today — problems solved on yash3100, walkthroughs published, and scenes drawn in your browser. No survey, no made-up multiples.
            </p>
          </div>
          <div className="a1-stats-grid">
            <div>
              <div className="a1-stat-num"><span data-count={solvedCount}>{solvedCount}</span></div>
              <p className="a1-stat-label">problems solved on LeetCode, counted live</p>
            </div>
            <div>
              <div className="a1-stat-num"><span data-count={walkthroughCount}>{walkthroughCount}</span></div>
              <p className="a1-stat-label">walkthroughs published on intCP</p>
            </div>
            <div>
              <div className="a1-stat-num"><span data-count={animationCount}>{animationCount}</span></div>
              <p className="a1-stat-label">Manim scenes drawn live in your browser</p>
            </div>
            <div>
              <div className="a1-stat-num"><span data-count={collections.length}>{collections.length}</span><span className="a1-suffix"> · </span></div>
              <p className="a1-stat-label">pattern collections to browse as a guest</p>
            </div>
          </div>
        </div>
      </section>

      {/* PATTERN NOTES (testimonials adapted) */}
      <section id="patterns" className="a1-section a1-wrap" style={{ scrollMarginTop: 84 }}>
        <div className="a1-center" data-reveal>
          <h2 className="a1-h2">Pattern notes worth keeping</h2>
          <p className="a1-sub" style={{ margin: '20px auto 0', maxWidth: 620 }}>
            Short lines from intCP’s own pattern notes — one per collection, in the words the site teaches with.
          </p>
        </div>

        <article className="a1-quote-featured" data-reveal>
          <p className="a1-quote-text">
            “The answer was never the hard part. Seeing why the window had to move was.”
          </p>
          <div className="a1-quote-line">
            <Avatar name="Sliding Window" style={{ width: 40, height: 40, fontSize: 13, border: 0 }} />
            <span>
              <strong>Sliding Window</strong>
              <small>intCP pattern note</small>
            </span>
          </div>
          <div className="a1-quote-stats">
            <span><strong>{solvedCount}</strong><small>problems solved</small></span>
            <span><strong>{walkthroughCount}</strong><small>walkthroughs</small></span>
            <span><strong>{animationCount}</strong><small>Manim scenes</small></span>
          </div>
        </article>

        <div className="a1-quote-grid">
          {collections.slice(1, 7).map((c, i) => (
            <article key={c.id} className="a1-quote-card" data-reveal style={{ transitionDelay: `${(i % 3) * 70}ms` }}>
              <p>{QUOTE_LINES[c.id] ?? c.description}</p>
              <div className="a1-quote-line" style={{ marginTop: 0 }}>
                <Avatar name={c.name} style={{ width: 38, height: 38, fontSize: 12, border: 0 }} />
                <span>
                  <strong>{c.name}</strong>
                  <small>intCP pattern note · {c.count} walkthroughs</small>
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ACCESS (pricing adapted) */}
      <section id="access" className="a1-wrap" style={{ scrollMarginTop: 84 }}>
        <div className="a1-center" data-reveal>
          <h2 className="a1-h2">Access that grows with your practice</h2>
          <p className="a1-sub" style={{ margin: '20px auto 0', maxWidth: 620 }}>
            Start as a guest with everything open. Sign in only when you want saves, the playground and a place to ask questions.
          </p>
          <div style={{ marginTop: 30 }}>
            <div className="a1-toggle" role="tablist" aria-label="Preview guest or member access">
              <button type="button" role="tab" aria-selected={accessView === 'guest'} className={accessView === 'guest' ? 'a1-on' : ''} onClick={() => setAccessView('guest')}>
                Guest view
              </button>
              <button type="button" role="tab" aria-selected={accessView === 'member'} className={accessView === 'member' ? 'a1-on' : ''} onClick={() => setAccessView('member')}>
                Member view<span className="a1-save">Free account</span>
              </button>
            </div>
          </div>
        </div>

        <div className="a1-access-grid">
          <article className={`a1-access-card${accessView === 'guest' ? ' a1-highlight' : ''}`} data-reveal>
            <h3>Guest</h3>
            <p className="a1-access-sub">For browsing and first attempts.</p>
            <div className="a1-price-row">
              <span className="a1-price">$0</span>
              <span className="a1-price-note">free to browse, forever — no card</span>
            </div>
            <Link href="/problems" className="a1-access-cta a1-btn-dark">Start browsing <ArrowRight size={16} aria-hidden="true" /></Link>
            <ul className="a1-access-list">
              <li><Check size={16} aria-hidden="true" /> All walkthroughs &amp; solutions</li>
              <li><Check size={16} aria-hidden="true" /> Every Manim scene</li>
              <li><Check size={16} aria-hidden="true" /> Collections &amp; instant search</li>
              <li><Check size={16} aria-hidden="true" /> No account needed</li>
            </ul>
          </article>

          <article className={`a1-access-card a1-featured${accessView === 'member' ? ' a1-highlight' : ''}`} data-reveal style={{ transitionDelay: '80ms' }}>
            <span className="a1-access-tag">Most practice</span>
            <h3>Member</h3>
            <p className="a1-access-sub">For saving, running and asking.</p>
            <div className="a1-price-row">
              <span className="a1-price">$0</span>
              <span className="a1-price-note">free account · no card, ever</span>
            </div>
            <Link href="/signup" className="a1-access-cta">Create free account <ArrowRight size={16} aria-hidden="true" /></Link>
            <ul className="a1-access-list">
              <li><Check size={16} aria-hidden="true" /> Everything in Guest</li>
              <li><Check size={16} aria-hidden="true" /> Save problems in Yours</li>
              <li><Check size={16} aria-hidden="true" /> Playground in your browser</li>
              <li><Check size={16} aria-hidden="true" /> Support inbox &amp; announcements</li>
            </ul>
          </article>

          <article className="a1-access-card" data-reveal style={{ transitionDelay: '160ms' }}>
            <h3>Stuck?</h3>
            <p className="a1-access-sub">A person answers — included for every member.</p>
            <div className="a1-price-row">
              <span className="a1-price">$0</span>
              <span className="a1-price-note">help@intcp.online, replies in the inbox</span>
            </div>
            <a href="mailto:help@intcp.online" className="a1-access-cta a1-btn-dark">Talk to us <ArrowRight size={16} aria-hidden="true" /></a>
            <ul className="a1-access-list">
              <li><Check size={16} aria-hidden="true" /> Everything in Member</li>
              <li><Check size={16} aria-hidden="true" /> Playground reports attach code &amp; output</li>
              <li><Check size={16} aria-hidden="true" /> Reply alerts when you opt in</li>
              <li><Check size={16} aria-hidden="true" /> Resolved mail, always</li>
            </ul>
          </article>
        </div>
        <p className="a1-access-note" data-reveal>intCP has no paid plans — the toggle just previews what changes when you sign in.</p>

        <div className={`a1-comp a1-col-${accessView}`} data-reveal>
          <h3>Compare access</h3>
          <div className="a1-comp-scroll">
            <div className="a1-comp-inner">
              <div className="a1-comp-head" aria-hidden="true">
                <span>Feature</span><span>Guest</span><span>Member</span><span>Help</span>
              </div>
              {COMPARE_GROUPS.map((group) => (
                <div key={group.label}>
                  <div className="a1-comp-group">{group.label}</div>
                  {group.rows.map((row, ri) => (
                    <div key={row.feature} className={`a1-comp-row${ri % 2 === 0 ? ' a1-alt' : ''}`}>
                      <span>{row.feature}</span>
                      {[row.guest, row.member, row.support].map((cell, ci) => (
                        <span key={ci} className="a1-cell">
                          {cell === 'included' ? (
                            <><Check size={16} aria-hidden="true" /><span className="sr-only">Included</span></>
                          ) : cell === 'dash' ? (
                            <span className="a1-dash" aria-label="Not included">—</span>
                          ) : (
                            cell
                          )}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="a1-section a1-wrap" style={{ scrollMarginTop: 84 }}>
        <div className="a1-faq-grid">
          <div data-reveal>
            <h2 className="a1-h2">Questions,<br />answered</h2>
            <p className="a1-sub" style={{ marginTop: 18, maxWidth: 380 }}>
              If yours is not here, write to us and a person will answer in the support inbox.
            </p>
            <a href="mailto:help@intcp.online" className="a1-text-link" style={{ marginTop: 22 }}>
              help@intcp.online <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
          <div data-reveal style={{ transitionDelay: '80ms' }}>
            {FAQS.map((faq, i) => {
              const open = faqOpen === i;
              return (
                <div key={faq.q} className={`a1-faq-item${open ? ' a1-open' : ''}`}>
                  <button
                    type="button"
                    className="a1-faq-q"
                    aria-expanded={open}
                    onClick={() => setFaqOpen(open ? -1 : i)}
                  >
                    {faq.q}
                    <span className="a1-faq-icon" aria-hidden="true">
                      {open ? <Plus size={15} /> : <Plus size={15} />}
                    </span>
                  </button>
                  <div className="a1-faq-a">
                    <div><p>{faq.a}</p></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="get-started" className="a1-wrap" style={{ scrollMarginTop: 84 }}>
        <Field className="a1-cta-field" >
          <div style={{ position: 'relative', zIndex: 1 }} data-reveal>
            <h2 className="a1-h2">Give your practice one place to think</h2>
            <p className="a1-sub" style={{ margin: '20px auto 0', maxWidth: 560 }}>
              Open a walkthrough in under a minute. Browse free as a guest — sign in only when you want to save.
            </p>
            <div style={{ marginTop: 34, display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/problems" className="a1-btn a1-btn-white">
                Start solving <ArrowRight size={17} className="a1-btn-arrow" aria-hidden="true" />
              </Link>
              <Link href="/manim" className="a1-btn a1-btn-ghost">See Manim</Link>
            </div>
          </div>
        </Field>
      </section>

      {/* PILOT FOOTER */}
      <footer className="a1-footer">
        <div className="a1-wrap">
          <div className="a1-footer-grid">
            <div className="a1-footer-brand">
              <span className="a1-brand" style={{ marginRight: 0 }}><LogoMark size={26} /> intCP</span>
              <p>Coding walkthroughs for people who like the final say — thought processes, not solutions.</p>
            </div>
            <nav className="a1-footer-col" aria-label="Product">
              <h4>Product</h4>
              <ul>
                <li><Link href="/problems">Problems</Link></li>
                <li><Link href="/collections">Collections</Link></li>
                <li><Link href="/manim">Manim</Link></li>
                <li><Link href="/playground">Playground</Link></li>
                <li><button type="button" className="a1-text-link" style={{ border: 0, padding: 0, fontSize: 15, color: 'var(--a1-muted)' }} onClick={() => scrollToId('workflow')}>How it works</button></li>
              </ul>
            </nav>
            <nav className="a1-footer-col" aria-label="Company">
              <h4>Company</h4>
              <ul>
                <li><Link href="/about">About</Link></li>
                <li><Link href="/lets-talk">Let’s Talk</Link></li>
                <li><a href="https://github.com/Yash200531" target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={13} aria-hidden="true" /></a></li>
                <li><a href="https://www.linkedin.com/in/yashy31" target="_blank" rel="noopener noreferrer">LinkedIn <ArrowUpRight size={13} aria-hidden="true" /></a></li>
              </ul>
            </nav>
            <nav className="a1-footer-col" aria-label="Account and resources">
              <h4>Account</h4>
              <ul>
                <li><Link href="/login">Log in</Link></li>
                <li><Link href="/signup">Sign up</Link></li>
                <li><Link href="/yours">Yours</Link></li>
                <li><a href="https://status.intcp.online" target="_blank" rel="noopener noreferrer">Status <ArrowUpRight size={13} aria-hidden="true" /></a></li>
                <li><a href="mailto:help@intcp.online">help@intcp.online</a></li>
              </ul>
            </nav>
          </div>
          <div className="a1-footer-bottom">
            <span>© 2026 intCP. Built for people who like the final say.</span>
            <span className="a1-footer-socials">
              <a href="https://github.com/Yash200531" target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={13} aria-hidden="true" /></a>
              <a href="https://www.linkedin.com/in/yashy31" target="_blank" rel="noopener noreferrer">LinkedIn <ArrowUpRight size={13} aria-hidden="true" /></a>
              <a href="mailto:help@intcp.online"><Mail size={14} aria-hidden="true" /> Email</a>
            </span>
          </div>
        </div>
      </footer>
      <p className="a1-pilot-note">Pilot page — /test1. The live homepage is unchanged while this layout is judged.</p>

      {/* FLOATING TOOLS */}
      <div className="a1-tools">
        <div style={{ position: 'relative' }}>
          {accentOpen && (
            <div className="a1-accent-menu" role="menu" aria-label="Accent color">
              <h5>Accent color</h5>
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={accent === a.id}
                  className="a1-accent-opt"
                  onClick={() => { setAccent(a.id); setAccentOpen(false); }}
                >
                  <span className="a1-accent-swatch" style={{ background: a.swatch }} aria-hidden="true" />
                  <span>{a.name}<small>{a.desc}</small></span>
                  {accent === a.id && <Check size={16} className="a1-accent-check" aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="a1-tool-btn"
            aria-label={`Accent color: ${ACCENTS.find((a) => a.id === accent)?.name}. Change accent color`}
            aria-expanded={accentOpen}
            onClick={() => setAccentOpen((v) => !v)}
          >
            <Palette size={19} aria-hidden="true" />
            <span className="a1-tool-dot" aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          className="a1-tool-btn"
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-pressed={dark}
          onClick={() => setDark((v) => !v)}
        >
          {dark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
