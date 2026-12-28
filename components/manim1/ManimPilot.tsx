'use client';

/* /manim1 pilot — the live /manim showcase rebuilt in the /test1
   (Arclight) theme: same Geist type, pill nav, rounded boxes and glow
   field, with spacing tightened for a showcase listing. Scene data,
   topic grouping, the shared ManimPlayer (small triangle, controls
   below the stage, cover frame/fullscreen, client-rendered) and every
   link are copied from app/manim/page.tsx; only the presentation
   differs. Live /manim is untouched. */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Moon, Palette, Sun } from 'lucide-react';
import ManimPlayer from '@/components/manim/ManimPlayer';
import { ACCENTS, LogoMark, type AccentId } from '@/components/test1/pilotData';
import PilotFooter from '@/components/pilots/PilotFooter';

export type PilotManimScene = {
  id: string;
  slug: string;
  title: string;
  description: string;
  durationSeconds: number;
  durationLabel: string | null;
  sourceFile: string;
  problemNumber: number | null;
  difficulty: string | null;
};

export type PilotManimTopic = {
  id: string;
  name: string;
  description: string;
  animations: PilotManimScene[];
};

type Props = {
  topics: PilotManimTopic[];
  sceneCount: number;
  linkedCount: number;
};

const GITHUB_REPO_URL = 'https://github.com/Yash200531/intCP';
const GITHUB_ISSUES_URL = 'https://github.com/Yash200531/intCP/issues';
const GITHUB_MANIM_DIR_URL = 'https://github.com/Yash200531/intCP/tree/main/manim';

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function ManimPilot({ topics, sceneCount, linkedCount }: Props) {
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
            aria-label="intCP manim1 pilot — back to top"
          >
            <LogoMark /> intCP
          </button>
          <div className="a1-nav-links">
            <button type="button" className="a1-nav-link a1-active" onClick={() => scrollToId('scenes')}>
              Scenes
            </button>
            <Link href="/problem1" className="a1-nav-link">Problems pilot</Link>
            <Link href="/collection1" className="a1-nav-link">Collections pilot</Link>
          </div>
          <Link href="/login" className="a1-nav-login">Log in</Link>
          <Link href="/signup" className="a1-nav-cta">Get started</Link>
        </nav>
      </div>

      {/* HERO */}
      <div className="a1-hero-outer">
        <div className="a1-field m1-hero-field">
          <div className="a1-field-grid" aria-hidden="true" />
          <div className="a1-blob a1-blob-a" aria-hidden="true" />
          <div className="a1-blob a1-blob-b" aria-hidden="true" />
          <div className="a1-hero-inner">
            <span className="a1-eyebrow a1-appear">
              <span className="a1-eyebrow-new">Pilot</span> /manim in the /test1 theme
            </span>
            <h1 className="a1-h1 a1-appear">Every animation, drawn live in your browser</h1>
            <p className="a1-hero-sub a1-appear">
              The same Manim showcase as the live page — rebuilt with the /test1 fonts, rounded
              boxes and pill controls, tightened so more of the screen is scenes. No video files:
              each animation renders client-side and links to its full walkthrough.
            </p>
            <div style={{ marginTop: 30, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="a1-btn a1-btn-dark" onClick={() => scrollToId('scenes')}>
                Browse the scenes <ArrowRight size={17} className="a1-btn-arrow" aria-hidden="true" />
              </button>
              <Link href="/manim" className="a1-btn a1-btn-ghost">Open classic manim</Link>
            </div>
            <div className="m1-stats" data-reveal>
              <div>
                <div className="m1-stat-num" data-count={sceneCount}>{sceneCount}</div>
                <div className="m1-stat-label">Manim scenes</div>
              </div>
              <div>
                <div className="m1-stat-num" data-count={topics.length}>{topics.length}</div>
                <div className="m1-stat-label">topics</div>
              </div>
              <div>
                <div className="m1-stat-num" data-count={linkedCount}>{linkedCount}</div>
                <div className="m1-stat-label">walkthroughs linked</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SCENES */}
      <section id="scenes" className="a1-wrap m1-section">
        <h2 className="m1-h2" data-reveal>Watch the intuition move</h2>
        <p className="a1-sub m1-sub" data-reveal>
          Short Manim animations for the idea behind classic problems — grouped by topic, each one
          opening its full walkthrough with steps, dry run and code.
        </p>

        <nav aria-label="Manim topic index" className="m1-index" data-reveal>
          {topics.map((topic) => (
            <a key={topic.id} href={`#${topic.id}`} className="m1-index-chip">
              {topic.name}
              <span className="m1-index-count">
                {topic.animations.length} {topic.animations.length === 1 ? 'scene' : 'scenes'}
              </span>
            </a>
          ))}
        </nav>

        <div className="m1-stack">
          {topics.map((topic) => (
            <section
              key={topic.id}
              id={topic.id}
              aria-labelledby={`${topic.id}-heading`}
              className="m1-panel"
              data-reveal
            >
              <div className="m1-panel-head">
                <h3 id={`${topic.id}-heading`} className="m1-panel-title">{topic.name}</h3>
                <p className="m1-panel-count">
                  {topic.animations.length} {topic.animations.length === 1 ? 'animation' : 'animations'}
                </p>
              </div>
              <p className="m1-panel-desc">{topic.description}</p>
              <div className="m1-grid">
                {topic.animations.map((animation) => (
                  <ManimSceneCard key={animation.id} animation={animation} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>

      {/* COLLABORATE */}
      <section aria-labelledby="collaborate-heading" className="a1-wrap m1-collab">
        <h2 id="collaborate-heading" className="m1-h2" data-reveal>Made an animation? Add yours.</h2>
        <p className="a1-sub m1-sub" data-reveal>
          Every Manim here is open source: the original ManimCE scene code sits in the{' '}
          <code>manim/</code> folder of the repo as the design reference, and the shipped
          animation is its recreation in <code>components/manim/scenes/</code>, drawn live in
          your browser. Add one for a walkthrough that does not have one yet and open a pull
          request — or suggest the next animation in an issue.
        </p>
        <div style={{ marginTop: 22, display: 'flex', gap: 12, flexWrap: 'wrap' }} data-reveal>
          <a href={GITHUB_MANIM_DIR_URL} target="_blank" rel="noopener noreferrer" className="a1-btn a1-btn-ghost">
            Browse the Manim sources ↗
          </a>
          <a href={GITHUB_ISSUES_URL} target="_blank" rel="noopener noreferrer" className="a1-btn a1-btn-dark">
            Suggest an animation ↗
          </a>
          <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className="a1-btn a1-btn-ghost">
            View on GitHub ↗
          </a>
        </div>
      </section>

      <section className="a1-wrap m1-cta">
        <p className="a1-sub" data-reveal>Ready for the steps, dry runs and code behind an animation?</p>
        <div style={{ marginTop: 18 }} data-reveal>
          <Link href="/problems" className="a1-btn a1-btn-dark">
            Browse all walkthroughs <ArrowRight size={17} className="a1-btn-arrow" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <PilotFooter />

      <p className="a1-pilot-note">
        Pilot page — /manim1. The classic <Link href="/manim">/manim</Link> is unchanged and live.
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

function ManimSceneCard({ animation }: { animation: PilotManimScene }) {
  return (
    <article className="m1-card">
      <div className="m1-card-inner">
        <div className="m1-stage">
          <ManimPlayer
            slug={animation.slug}
            title={animation.title}
            durationSeconds={animation.durationSeconds}
          />
        </div>
        <div className="m1-meta">
          {animation.durationLabel && <span>{animation.durationLabel}</span>}
          {animation.problemNumber != null && (
            <span className="m1-num">#{animation.problemNumber}</span>
          )}
          {animation.difficulty && (
            <span className={`m1-diff m1-diff-${animation.difficulty}`}>{animation.difficulty}</span>
          )}
        </div>
        <h4 className="m1-title">{animation.title}</h4>
        <p className="m1-desc">{animation.description}</p>
        <div className="m1-links">
          <Link href={`/problems/${animation.slug}`} className="m1-walk">
            Full walkthrough →
          </Link>
          <a
            href={`https://github.com/Yash200531/intCP/blob/main/manim/${animation.sourceFile}`}
            target="_blank"
            rel="noopener noreferrer"
            className="m1-src"
          >
            Source ↗
          </a>
        </div>
      </div>
    </article>
  );
}
