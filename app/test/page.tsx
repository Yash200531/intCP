import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Bell,
  BookOpen,
  Bookmark,
  Clapperboard,
  Code,
  FolderOpen,
  Mail,
  Search,
} from 'lucide-react';
import { getAllProblems } from '@/lib/problems';
import { COLLECTIONS } from '@/lib/collections';
import { MANIM_ANIMATIONS } from '@/lib/manim';
import DotMorph from '@/components/testhub/DotMorph';
import {
  FaqAccordion,
  LimitsDemo,
  QueueDemo,
  QuoteRotator,
  TpMotion,
  type QueueProblem,
} from '@/components/testhub/TestPilotSections';
import './pilot.css';

export const metadata: Metadata = {
  title: 'intCP test — a calmer homepage pilot',
  description:
    'A pilot redesign of the intCP homepage: walkthroughs drawn live in your browser, problems organised by pattern, and thinking before solutions.',
  robots: { index: false, follow: false },
};

function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

const STATEMENT_POINTS = [
  {
    lead: 'Works in the background.',
    rest: 'Every walkthrough is already drawn and waiting — approach, dry run and code, with nothing to install.',
  },
  {
    lead: 'Stops at your lines.',
    rest: 'Hints first, dry run second, full solution last. The spoiler never jumps the queue.',
  },
  {
    lead: 'Moves on your yes.',
    rest: 'Save a problem, open the playground, ask us a question — one touch from any device.',
  },
];

const BUSY_CARDS = [
  {
    title: 'Reads the problem first',
    body: 'Examples, constraints and the trap doors — before a single line of solution.',
    visual: 'nums = [2, 7, 11, 15]   target = 9\n→ indices [0, 1]\nwhy? 2 + 7 = 9',
  },
  {
    title: 'Draws the dry run',
    body: 'Each idea moves on screen, step by step, in an animation rendered live in your browser.',
    visual: 'lo ──▶ ....... ◀── hi\n      shrink the window',
  },
  {
    title: 'Then shows the code',
    body: 'Java and C++ side by side, with the reasoning attached to the lines that matter.',
    visual: 'map.put(nums[i], i)\nlook up complement\nreturn once, cleanly',
  },
  {
    title: 'Names the pattern',
    body: 'Every problem files itself under its collection, so the next one feels familiar.',
    visual: 'Hash Maps & Counting\n69 walkthroughs · 9 collections',
  },
];

const WORKS = [
  { icon: BookOpen, title: 'Walkthroughs', body: 'Approach first, code second — on every problem.' },
  { icon: Clapperboard, title: 'Manim scenes', body: 'Short animations drawn live, no video files to buffer.' },
  { icon: Code, title: 'Playground', body: 'Run a full Java program with Scanner input, in your browser.' },
  { icon: FolderOpen, title: 'Collections', body: 'Problems grouped by the pattern they teach.' },
  { icon: Bookmark, title: 'Saved problems', body: 'Keep your set with your account, ready on any device.' },
  { icon: Mail, title: 'Support inbox', body: 'Ask from Yours — a person answers, right in your inbox.' },
  { icon: Search, title: 'Instant search', body: 'Find by number, name, pattern or tag as you type.' },
  { icon: Bell, title: 'Reply alerts', body: 'Opt in per issue and team replies reach your mail too.' },
];

const TIERS = [
  {
    name: 'Guest',
    tagline: 'For reading and revising today.',
    price: 'Free',
    per: 'forever',
    featured: false,
    cta: { label: 'Explore problems', href: '/problems' },
    features: ['Every walkthrough', 'Manim animations', 'Pattern collections', 'Instant search'],
  },
  {
    name: 'Account',
    tagline: 'For building your own set.',
    price: 'Free',
    per: 'forever',
    featured: true,
    badge: 'Start here',
    cta: { label: 'Create free account', href: '/signup' },
    features: ['Saved problems', 'Your Yours section', 'Support inbox', 'Rate resolved threads'],
  },
  {
    name: 'Playground',
    tagline: 'For writing and running code.',
    price: 'Free',
    per: 'forever',
    featured: false,
    cta: { label: 'Open the playground', href: '/playground' },
    features: ['Full Java programs', 'Scanner input', 'Template imports', 'Failure reports with context'],
  },
];

export default function TestPilotPage() {
  const all = getAllProblems();
  const bySlug = new Map(all.map((p) => [p.slug, p]));
  const picks = [
    bySlug.get('target-pair-match') ?? all.find((p) => p.difficulty === 'Easy'),
    all.find((p) => p.difficulty === 'Medium'),
    all.find((p) => p.difficulty === 'Hard'),
    bySlug.get('alternating-lights-in-a-circle') ??
      all.find((p) => p.difficulty === 'Easy' && p.slug !== 'target-pair-match'),
  ].filter((p): p is NonNullable<typeof p> => Boolean(p));

  const queueProblems: QueueProblem[] = picks.map((p) => ({
    slug: p.slug,
    title: p.title,
    number: p.number,
    difficulty: p.difficulty,
    tags: p.tags,
    description: stripHtml(p.description).slice(0, 300),
  }));

  const walkthroughCount = all.length;
  const animationCount = MANIM_ANIMATIONS.length;

  return (
    <div className="tp-root">
      <TpMotion />
      {/* HERO */}
      <section className="tp-hero tp-wrap">
        <DotMorph className="tp-hero-canvas" texts={['{ }', 'intCP', '[ ]', '</>']} holdSeconds={5} step={7} />
        <h1 className="tp-serif tp-reveal" style={{ animationDelay: '60ms' }}>The coding practice that keeps you thinking</h1>
        <p className="tp-lead tp-reveal" style={{ animationDelay: '140ms' }}>
          intCP explains the idea first — watch it move, try the dry run, and only then
          read the code. No solution dumps, no memorising answers.
        </p>
        <div className="tp-hero-actions tp-reveal" style={{ animationDelay: '220ms' }}>
          <Link className="tp-btn-dark" href="/problems">Explore problems</Link>
          <Link className="tp-btn-text" href="/manim">See how it works</Link>
        </div>
      </section>

      {/* STATEMENT */}
      <section className="tp-wrap tp-split" aria-label="How intCP works">
        <div className="tp-reveal">
          <h2 className="tp-serif tp-h2">
            Most practice sites hand you the answer. intCP keeps you in the loop: the idea moves on screen, and every step still waits for you.
          </h2>
          <div className="tp-statement-points">
            {STATEMENT_POINTS.map((point) => (
              <p key={point.lead} className="tp-statement-point">
                <span aria-hidden="true">▪</span>
                <span><strong>{point.lead}</strong> {point.rest}</span>
              </p>
            ))}
          </div>
        </div>
        <DotMorph className="tp-split-canvas" texts={['</>', 'intCP', '{ }', '[ ]']} holdSeconds={6} step={7} />
      </section>

      {/* QUEUE */}
      <section className="tp-section tp-wrap">
        <div className="tp-center tp-reveal">
          <h2 className="tp-serif tp-h2">One quiet queue for every problem</h2>
          <p className="tp-lead" style={{ maxWidth: 640, margin: '20px auto 0' }}>
            Everything intCP prepares lands in one place, grouped by difficulty,
            with the context you need to pick your next solve in a second.
          </p>
        </div>
        <div className="tp-queue-shell tp-reveal">
          <QueueDemo problems={queueProblems} walkthroughCount={walkthroughCount} />
        </div>
        <div className="tp-mini-row">
          <div>
            <h3>Context comes attached</h3>
            <p>Every walkthrough shows the problem, the pattern and why it needs your brain first.</p>
          </div>
          <div>
            <h3>Try before the answer</h3>
            <p>Run a hint, watch the dry run, change a word of code. It learns from what you try.</p>
          </div>
          <div>
            <h3>Undo is a browser tab</h3>
            <p>Changed your mind? Every page, save and run is right there to revisit, instantly.</p>
          </div>
        </div>
      </section>

      {/* BUSYWORK CARDS */}
      <section className="tp-section tp-wrap" style={{ paddingTop: 0 }}>
        <div className="tp-center tp-reveal">
          <h2 className="tp-serif tp-h2">Handles the hard part,<br />start to finish</h2>
          <p className="tp-lead" style={{ maxWidth: 640, margin: '20px auto 0' }}>
            Four pieces on every walkthrough page, each shaped around how you actually revise.
          </p>
        </div>
        <div className="tp-cards-2x2">
          {BUSY_CARDS.map((card, i) => (
            <article key={card.title} className="tp-busy-card tp-glow tp-reveal" style={{ animationDelay: `${(i % 2) * 80}ms` }}>
              <div className="tp-busy-visual"><pre>{card.visual}</pre></div>
              <div className="tp-busy-body">
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* LIMITS */}
      <section className="tp-wrap tp-split" aria-label="Your pace, your rules">
        <div className="tp-reveal">
          <h2 className="tp-serif tp-h2">You set the pace.<br />It stays behind it.</h2>
          <p className="tp-lead" style={{ marginTop: 22, maxWidth: 520 }}>
            Set your guardrails once. Anything past them — spoilers, unearned solutions,
            answers before effort — waits for you, every single time.
          </p>
        </div>
        <LimitsDemo walkthroughCount={walkthroughCount} animationCount={animationCount} />
      </section>

      {/* WORKS WHERE */}
      <section className="tp-section tp-wrap">
        <div className="tp-center tp-reveal">
          <h2 className="tp-serif tp-h2">Works where your practice<br />already lives</h2>
          <p className="tp-lead" style={{ maxWidth: 640, margin: '20px auto 0' }}>
            The pieces you use every day, in a few minutes, under the same thinking-first rules.
          </p>
        </div>
        <div className="tp-works-grid">
          {WORKS.map((item, i) => (
            <article key={item.title} className="tp-work-card tp-glow tp-reveal" style={{ animationDelay: `${(i % 4) * 60}ms` }}>
              <span className="tp-work-icon"><item.icon size={20} strokeWidth={1.75} aria-hidden="true" /></span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* QUOTES */}
      <section className="tp-section tp-wrap" style={{ paddingTop: 0 }}>
        <div className="tp-center tp-reveal">
          <h2 className="tp-serif tp-h2">Notes from the patterns</h2>
        </div>
        <QuoteRotator />
        <div className="tp-stats tp-reveal">
          <div>
            <div className="tp-stat-num">{walkthroughCount}</div>
            <div className="tp-stat-label">walkthroughs, syncing as new ones land</div>
          </div>
          <div>
            <div className="tp-stat-num">{animationCount}</div>
            <div className="tp-stat-label">Manim animations, drawn live in your browser</div>
          </div>
          <div>
            <div className="tp-stat-num">{COLLECTIONS.length}</div>
            <div className="tp-stat-label">pattern collections, no login needed</div>
          </div>
        </div>
      </section>

      {/* TIERS */}
      <section className="tp-section tp-wrap" style={{ paddingTop: 0 }}>
        <div className="tp-center tp-reveal">
          <h2 className="tp-serif tp-h2">Simple ways in,<br />all of them free</h2>
          <p className="tp-lead" style={{ maxWidth: 600, margin: '20px auto 0' }}>
            Start as a guest. Add an account when you want saves and your own corner.
          </p>
        </div>
        <div className="tp-tiers">
          {TIERS.map((tier, i) => (
            <article key={tier.name} className={`tp-tier tp-glow tp-reveal${tier.featured ? ' featured' : ''}`} style={{ animationDelay: `${i * 80}ms` }}>
              {'badge' in tier && tier.badge ? <span className="tp-tier-badge">{tier.badge}</span> : null}
              <h3>{tier.name}</h3>
              <p className="tp-tier-sub">{tier.tagline}</p>
              <p className="tp-tier-price">{tier.price} <small>{tier.per}</small></p>
              <ul>
                {tier.features.map((f) => <li key={f}>{f}</li>)}
              </ul>
              <Link className={tier.featured ? 'tp-btn-dark' : 'tp-btn-ghost'} href={tier.cta.href}>{tier.cta.label}</Link>
            </article>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="tp-section tp-wrap" style={{ paddingTop: 0 }}>
        <div className="tp-split" style={{ alignItems: 'start', padding: 0 }}>
          <div>
            <h2 className="tp-serif tp-h2">Questions,<br />answered</h2>
            <p className="tp-lead" style={{ marginTop: 20 }}>
              Anything else on your mind? Write to{' '}
              <a href="mailto:help@intcp.online" style={{ color: 'inherit', fontWeight: 600 }}>help@intcp.online</a>{' '}
              and a person will answer.
            </p>
          </div>
          <FaqAccordion />
        </div>
      </section>

      {/* CTA */}
      <section className="tp-cta tp-wrap tp-reveal">
        <h2 className="tp-serif tp-h2">Give your practice a thinking cap</h2>
        <p className="tp-lead" style={{ maxWidth: 620, margin: '22px auto 0' }}>
          Start in minutes. Keep every decision that matters, and let the animations do the heavy lifting.
        </p>
        <div className="tp-hero-actions">
          <Link className="tp-btn-dark" href="/problems">Explore problems</Link>
          <Link className="tp-btn-text" href="/lets-talk">Talk to us</Link>
        </div>
      </section>

      {/* FOOTER WORD */}
      <div className="tp-wrap">
        <DotMorph className="tp-footer-word" texts={['intCP']} holdSeconds={6} step={5} glyphScale={0.82} />
        <div className="tp-footer-line">
          <span>© 2026 intCP. Built for people who like the final say.</span>
          <span>Thought processes, not solutions.</span>
        </div>
        <p className="tp-pilot-note">Pilot page — the live homepage is unchanged while this is judged.</p>
      </div>
    </div>
  );
}
