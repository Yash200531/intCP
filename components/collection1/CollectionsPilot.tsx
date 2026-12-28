'use client';

/* /collection1 pilot — the live /collections page rebuilt in the
   /test1 (Arclight) theme: same Geist type, pill nav, rounded boxes
   and glow field, with spacing tightened for a listing page.
   Collections, patterns, counts and every link mirror the live page
   (lib/collections data resolved by tag, so new walkthroughs join
   automatically); only the presentation differs. Note: the live
   /collections page currently has no cover photos (the rolled-back
   gallery images were removed from the repo), so this pilot adds
   none — it mirrors live content faithfully. Live /collections is
   untouched. */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Moon, Palette, Sun } from 'lucide-react';
import { ACCENTS, LogoMark, type AccentId } from '@/components/test1/pilotData';
import PilotFooter from '@/components/pilots/PilotFooter';

export type PilotCollectionProblem = {
  slug: string;
  number: number;
  title: string;
  difficulty: string;
  tags: string[];
};

export type PilotCollection = {
  id: string;
  name: string;
  description: string;
  summary: string;
  problems: PilotCollectionProblem[];
};

type Props = {
  collections: PilotCollection[];
  patterns: { pattern: string; count: number }[];
  walkthroughTotal: number;
};

const GITHUB_REPO_URL = 'https://github.com/Yash200531/intCP';
const GITHUB_ISSUES_URL = 'https://github.com/Yash200531/intCP/issues';

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function CollectionsPilot({ collections, patterns, walkthroughTotal }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [dark, setDark] = useState(false);
  const [accent, setAccent] = useState<AccentId>('ember');
  const [accentOpen, setAccentOpen] = useState(false);

  /* Scroll reveals + animated counters (same pattern as /test1, /problem1) */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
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
    root.querySelectorAll('[data-reveal]').forEach((el) => revealIO.observe(el));

    const counterIO = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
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

  return (
    <div ref={rootRef} className="a1-root" data-accent={accent} data-theme={dark ? 'dark' : 'light'}>
      {/* FLOATING PILL NAV */}
      <div className="a1-nav-shell">
        <nav className="a1-nav" aria-label="Pilot page sections">
          <button
            type="button"
            className="a1-brand"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="intCP collection1 pilot — back to top"
          >
            <LogoMark /> intCP
          </button>
          <div className="a1-nav-links">
            <button type="button" className="a1-nav-link a1-active" onClick={() => scrollToId('collections')}>
              Collections
            </button>
            <Link href="/problem1" className="a1-nav-link">Problems pilot</Link>
            <Link href="/manim1" className="a1-nav-link">Manim pilot</Link>
          </div>
          <Link href="/login" className="a1-nav-login">Log in</Link>
          <Link href="/signup" className="a1-nav-cta">Get started</Link>
        </nav>
      </div>

      {/* HERO */}
      <div className="a1-hero-outer">
        <div className="a1-field c1-hero-field">
          <div className="a1-field-grid" aria-hidden="true" />
          <div className="a1-blob a1-blob-a" aria-hidden="true" />
          <div className="a1-blob a1-blob-b" aria-hidden="true" />
          <div className="a1-hero-inner">
            <span className="a1-eyebrow a1-appear">
              <span className="a1-eyebrow-new">Pilot</span> /collections in the /test1 theme
            </span>
            <h1 className="a1-h1 a1-appear">One pattern at a time, until it sticks</h1>
            <p className="a1-hero-sub a1-appear">
              Walkthroughs grouped by the <strong>pattern</strong> behind them, so you can study
              one way of thinking at a time — then spot it again in a problem you have never seen.
              Rebuilt with the /test1 fonts, rounded boxes and pill controls; new pages join their
              collections automatically.
            </p>
            <div style={{ marginTop: 30, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="a1-btn a1-btn-dark" onClick={() => scrollToId('collections')}>
                Browse collections <ArrowRight size={17} className="a1-btn-arrow" aria-hidden="true" />
              </button>
              <Link href="/collections" className="a1-btn a1-btn-ghost">Open classic collections</Link>
            </div>
            <div className="c1-stats" data-reveal>
              <div>
                <div className="c1-stat-num" data-count={collections.length}>{collections.length}</div>
                <div className="c1-stat-label">collections</div>
              </div>
              <div>
                <div className="c1-stat-num" data-count={walkthroughTotal}>{walkthroughTotal}</div>
                <div className="c1-stat-label">walkthroughs</div>
              </div>
              <div>
                <div className="c1-stat-num" data-count={patterns.length}>{patterns.length}</div>
                <div className="c1-stat-label">patterns</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* COLLECTION INDEX */}
      <section id="collections" className="a1-wrap c1-section">
        <h2 className="c1-h2" data-reveal>Study by pattern</h2>
        <p className="a1-sub c1-sub" data-reveal>
          Open source · built in the open — collections grow with the community, and suggestions
          are welcomed on GitHub.
        </p>
        <div className="c1-index-grid" data-reveal>
          {collections.map((collection) => (
            <a key={collection.id} href={`#${collection.id}`} className="c1-link">
              <div className="c1-card">
                <div className="c1-card-inner">
                  <div className="c1-card-top">
                    <span className="c1-count">
                      {collection.problems.length}{' '}
                      {collection.problems.length === 1 ? 'walkthrough' : 'walkthroughs'}
                    </span>
                  </div>
                  <h3 className="c1-card-title">{collection.name}</h3>
                  <p className="c1-card-summary">{collection.summary}</p>
                  <p className="c1-open">
                    Open collection{' '}
                    <span aria-hidden="true" className="c1-open-arrow">↓</span>
                  </p>
                </div>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* BROWSE BY PATTERN */}
      <section aria-labelledby="patterns-heading" className="a1-wrap c1-section">
        <h2 id="patterns-heading" className="c1-h3" data-reveal>Browse by pattern</h2>
        <p className="a1-sub c1-sub" data-reveal>
          Every tag on the site, most-used first. Picking one opens the problems page already
          filtered to that pattern.
        </p>
        <div className="c1-patterns" data-reveal>
          {patterns.map(({ pattern, count }) => (
            <Link
              key={pattern}
              href={`/problems?pattern=${encodeURIComponent(pattern)}`}
              className="c1-pattern-chip"
            >
              {pattern}
              <span className="c1-pattern-count">{count}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* COLLECTION SECTIONS */}
      <div className="a1-wrap">
        <div className="c1-stack">
          {collections.map((collection) => (
            <section
              key={collection.id}
              id={collection.id}
              aria-labelledby={`${collection.id}-heading`}
              className="c1-panel"
              data-reveal
            >
              <div className="c1-panel-head">
                <h3 id={`${collection.id}-heading`} className="c1-panel-title">{collection.name}</h3>
                <p className="c1-panel-meta">
                  {collection.problems.length}{' '}
                  {collection.problems.length === 1 ? 'walkthrough' : 'walkthroughs'} ·{' '}
                  {collection.summary}
                </p>
              </div>
              <p className="c1-panel-desc">{collection.description}</p>
              <ul className="c1-rows">
                {collection.problems.map((problem) => (
                  <li key={problem.slug}>
                    <Link href={`/problems/${problem.slug}`} className="c1-row">
                      <span className="c1-row-num">#{problem.number}</span>
                      <span className="c1-row-body">
                        <span className="c1-row-title">{problem.title}</span>
                        <span className="c1-row-tags">{problem.tags.join(' · ')}</span>
                      </span>
                      <span className={`c1-diff c1-diff-${problem.difficulty}`}>
                        {problem.difficulty}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="c1-suggest">
                Missing a walkthrough in this collection?{' '}
                <a href={GITHUB_ISSUES_URL} target="_blank" rel="noopener noreferrer">
                  Suggest it on GitHub ↗
                </a>
              </p>
            </section>
          ))}
        </div>
      </div>

      {/* COLLABORATE */}
      <section aria-labelledby="collaborate-heading" className="a1-wrap c1-collab">
        <h2 id="collaborate-heading" className="c1-h2" data-reveal>Added a feature? Show the community.</h2>
        <p className="a1-sub c1-sub" data-reveal>
          intCP is open source and built for contributors. Fork it, add a walkthrough or a new
          collection, and open a pull request — or start smaller with an issue and a suggestion.
        </p>
        <div className="c1-index-grid" data-reveal>
          <div className="c1-card">
            <div className="c1-card-inner">
              <h3 className="c1-card-title">Suggest a collection</h3>
              <p className="c1-card-summary">
                See a pattern we have not grouped yet? Open an issue and tell us which problems
                belong in it.
              </p>
              <p className="c1-open">
                <a href={GITHUB_ISSUES_URL} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                  Open an issue ↗
                </a>
              </p>
            </div>
          </div>
          <div className="c1-card">
            <div className="c1-card-inner">
              <h3 className="c1-card-title">Add a walkthrough</h3>
              <p className="c1-card-summary">
                Share a different solution strategy, or a brand-new page — new walkthroughs join
                their collections automatically by tag.
              </p>
              <p className="c1-open">
                <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                  Fork on GitHub ↗
                </a>
              </p>
            </div>
          </div>
          <div className="c1-card">
            <div className="c1-card-inner">
              <h3 className="c1-card-title">Improve an explanation</h3>
              <p className="c1-card-summary">
                Rewrite a section that could be clearer, add a beginner tip, or fix a gap in the
                reasoning on an existing page.
              </p>
              <p className="c1-open">
                <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                  Contribute ↗
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="a1-wrap c1-cta">
        <p className="a1-sub" data-reveal>Prefer the full list? Every walkthrough, searchable and filterable.</p>
        <div style={{ marginTop: 18 }} data-reveal>
          <Link href="/problems" className="a1-btn a1-btn-dark">
            Browse all walkthroughs <ArrowRight size={17} className="a1-btn-arrow" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <PilotFooter />

      <p className="a1-pilot-note">
        Pilot page — /collection1. The classic <Link href="/collections">/collections</Link> is unchanged and live.
      </p>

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
