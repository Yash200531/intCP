'use client';

/* /test1 pilot — Arclight-style page mapped to intCP. */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clapperboard,
  Hash,
  Mail,
  Moon,
  Palette,
  Sun,
} from 'lucide-react';
import {
  ACCENTS,
  Avatar,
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
import ScrollStack from './ScrollStack';
import HoloMosaic, { type HoloSpectrum } from './HoloMosaic';
import PilotPillNav from '@/components/pilots/PilotPillNav';

type Props = {
  picks: PilotProblem[];
  collections: PilotCollection[];
  searchIndex: SearchProblem[];
  walkthroughCount: number;
  animationCount: number;
  solvedCount: number;
  featuredManimTitle: string;
};

/* Holo Mosaic colour mapping for the two /test1 fields (hero + closing
   card): the reference `warm` spectrum (golds/reds) for the default Ember
   accent, `cool` for Sky/Jade and muted `pearl` for Graphite, with the
   tile base matched to each mode's field surface so the seams blend in.
   Light mode uses the reference lightMode ink-on-pale rendering. */
const HOLO_THEMES: Record<
  AccentId,
  {
    spectrum: HoloSpectrum;
    saturation: number;
    lightColor: string;
    lightMetal: string;
    darkColor: string;
    darkMetal: string;
  }
> = {
  ember: { spectrum: 'warm', saturation: 0.55, lightColor: '#f6efe5', lightMetal: '#eec39f', darkColor: '#1e1712', darkMetal: '#8a7462' },
  rose: { spectrum: 'warm', saturation: 0.5, lightColor: '#f8ecea', lightMetal: '#e9bcc4', darkColor: '#1f1518', darkMetal: '#8a6d74' },
  sky: { spectrum: 'cool', saturation: 0.5, lightColor: '#edf1f4', lightMetal: '#b8d2e4', darkColor: '#121a1f', darkMetal: '#6f8a9c' },
  jade: { spectrum: 'cool', saturation: 0.5, lightColor: '#ecf3ed', lightMetal: '#b9dbc6', darkColor: '#121a15', darkMetal: '#6e8f7c' },
  graphite: { spectrum: 'pearl', saturation: 0.12, lightColor: '#f1f1f2', lightMetal: '#d9d9dd', darkColor: '#171717', darkMetal: '#7d7d82' },
};

function Field({
  children,
  className = '',
  dark,
  accent,
  holoVariation,
}: {
  children: ReactNode;
  className?: string;
  dark: boolean;
  accent: AccentId;
  holoVariation: number;
}) {
  const holoTheme = HOLO_THEMES[accent];
  return (
    <div className={`a1-field a1-field--holo ${className}`}>
      {/* Holo Mosaic backdrop (React Bits pattern, adapted): replaces the
          drifting peach blobs on this pilot only. The layer sits above the
          field gradient fallback and below the content; its mask keeps the
          tiles toward the lower field, where the glow sits in both
          reference screenshots, so the headline stays calm. */}
      <HoloMosaic
        color={dark ? holoTheme.darkColor : holoTheme.lightColor}
        metalColor={dark ? holoTheme.darkMetal : holoTheme.lightMetal}
        spectrum={holoTheme.spectrum}
        lightMode={!dark}
        saturation={holoTheme.saturation}
        intensity={dark ? 0.55 : 0.8}
        opacity={dark ? 0.55 : 0.62}
        fade={0.4}
        tileSize={1.2}
        gap={0.09}
        roundness={0.18}
        bevel={0.3}
        scatter={0.25}
        tilt={0.3}
        swirl={0.85}
        ripple={0.45}
        bands={1.1}
        softness={0.65}
        glitter={0.35}
        sheen={dark ? 0.35 : 0.45}
        grain={0.05}
        speed={0.32}
        variation={holoVariation}
        mouseStrength={0.55}
        mouseRadius={0.22}
        intro
        mouseInteraction
        flipOnClick
        dpr={1.5}
        className="a1-holo-layer"
      />
      <div className="a1-field-grid" aria-hidden="true" />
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

  const hashMaps = collections.find((c) => c.id === 'hash-maps-counting') ?? collections[0];

  return (
    <div ref={rootRef} className="a1-root" data-accent={accent} data-theme={dark ? 'dark' : 'light'}>
      {/* FLOATING PILL NAV — shared pilot pill. The old upper header is
          not rendered on pilot routes (see app/layout + SiteChrome), so
          this black pill is the only header here. Announcements stay out
          to match the reference; the live announcement component is
          untouched on live pages. */}
      <PilotPillNav currentHref="/test1" />

      {/* HERO */}
      <div className="a1-hero-outer">
        <Field dark={dark} accent={accent} holoVariation={0}>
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

        <ScrollStack
          itemDistance={88}
          itemStackDistance={24}
          stackPosition="15%"
          itemScale={0.05}
          baseScale={0.82}
          dimAmount={0.14}
          holdDistance={180}
          smoothScroll
          snap={false}
          className="a1-workflow-stack"
          itemClassName="a1-workflow-stack-item"
        >
          <article className="a1-step">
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

          <article className="a1-step">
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

          <article className="a1-step">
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
        </ScrollStack>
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

      {/* CTA */}
      <section id="get-started" className="a1-wrap" style={{ scrollMarginTop: 84 }}>
        <Field className="a1-cta-field" dark={dark} accent={accent} holoVariation={7} >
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
