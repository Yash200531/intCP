'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';

export type QueueProblem = {
  slug: string;
  title: string;
  number: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  tags: string[];
  description: string;
};

const FILTERS = ['All', 'Easy', 'Medium', 'Hard'] as const;
type Filter = (typeof FILTERS)[number];

function DotMark({ seed }: { seed: number }) {
  return (
    <span className="tp-dotmark" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={i === (seed % 9) ? 'on' : undefined} />
      ))}
    </span>
  );
}

export function QueueDemo({ problems, walkthroughCount }: { problems: QueueProblem[]; walkthroughCount: number }) {
  const [filter, setFilter] = useState<Filter>('All');
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const visible = useMemo(
    () => (filter === 'All' ? problems : problems.filter((p) => p.difficulty === filter)),
    [filter, problems],
  );

  return (
    <div className="tp-queue-card tp-glow">
      <div className="tp-queue-head">
        <div className="tp-queue-title">
          <span>Waiting for you</span>
          <span className="tp-count-badge">{visible.length}</span>
        </div>
        <div className="tp-filter-row" role="tablist" aria-label="Filter problems by difficulty">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              className={`tp-filter-btn${filter === f ? ' active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <ul className="tp-queue-list">
        {visible.map((p, i) => {
          const open = openSlug === p.slug;
          return (
            <li key={p.slug} className="tp-queue-row tp-glow">
              <span className="tp-row-icon"><DotMark seed={p.number + i} /></span>
              <div className="tp-row-main">
                <p className="tp-row-title">#{p.number} {p.title}</p>
                <p className="tp-row-sub">{p.tags.join(' · ') || p.difficulty}</p>
                <div className={`tp-expand${open ? ' open' : ''}`} aria-hidden={!open}>
                  <div>
                    <div className="tp-row-review">
                      <p>{p.description}</p>
                      <p className="tp-row-tags">
                        {p.tags.map((t) => <span key={t} className="tp-tag">{t}</span>)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <span className="tp-row-diff">{p.difficulty}</span>
              <button
                type="button"
                className="tp-review-btn"
                aria-expanded={open}
                onClick={() => setOpenSlug(open ? null : p.slug)}
              >
                Review <span aria-hidden="true" className={`tp-chev${open ? ' open' : ''}`}>▾</span>
              </button>
              <Link className="tp-solve-btn" href={`/problems/${p.slug}`}>Solve</Link>
            </li>
          );
        })}
      </ul>

      <div className="tp-queue-foot">
        <span><strong>{walkthroughCount}</strong> walkthroughs live</span>
        <span><strong>0</strong> solutions dumped without the thinking</span>
      </div>
    </div>
  );
}

const LIMIT_COPY = [
  { min: 0, max: 24, label: 'Show me the full solution now' },
  { min: 25, max: 49, label: 'After a first attempt' },
  { min: 50, max: 74, label: 'After I try the dry run' },
  { min: 75, max: 100, label: 'Only when I ask for it' },
];

const SWITCHES = [
  { title: 'Solutions stay hidden', sub: 'Hints and the dry run come first, always' },
  { title: 'Manim before code', sub: 'Watch the idea move before reading the code' },
  { title: 'Patterns, not memorising', sub: 'Every problem files itself under its collection' },
];

export function LimitsDemo({ walkthroughCount, animationCount }: { walkthroughCount: number; animationCount: number }) {
  const [value, setValue] = useState(75);
  const [on, setOn] = useState<boolean[]>([true, true, true]);
  const copy = LIMIT_COPY.find((c) => value >= c.min && value <= c.max) ?? LIMIT_COPY[3];

  return (
    <div className="tp-limits-card tp-glow">
      <div className="tp-limit-line">
        <label htmlFor="tp-limit-range">Show the full solution</label>
        <span className="tp-limit-value">{copy.label}</span>
      </div>
      <input
        id="tp-limit-range"
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className="tp-range"
        aria-describedby="tp-limit-caption"
      />
      <p id="tp-limit-caption" className="tp-limit-caption">
        {value}% guarded — the further right, the more the walkthrough makes you think first.
      </p>
      <div className="tp-switch-list">
        {SWITCHES.map((s, i) => (
          <div key={s.title} className="tp-switch-row">
            <div>
              <p className="tp-switch-title">{s.title}</p>
              <p className="tp-switch-sub">{s.sub}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={on[i]}
              aria-label={s.title}
              className={`tp-switch${on[i] ? ' on' : ''}`}
              onClick={() => setOn((prev) => prev.map((v, j) => (j === i ? !v : v)))}
            >
              <span />
            </button>
          </div>
        ))}
      </div>
      <div className="tp-limits-foot">
        <span><strong>{walkthroughCount}</strong> walkthroughs</span>
        <span><strong>{animationCount}</strong> drawn live in your browser</span>
      </div>
    </div>
  );
}

const QUOTES = [
  {
    text: '“Two ends walk towards each other until the answer has nowhere left to hide.”',
    by: 'Two Pointers',
  },
  {
    text: '“Keep a window that is always valid, and let the right edge do the asking.”',
    by: 'Sliding Window',
  },
  {
    text: '“Store what you have seen, so the complement is never more than a lookup away.”',
    by: 'Hash Maps & Counting',
  },
  {
    text: '“Every tree problem is a root, two subtrees, and the patience to combine them.”',
    by: 'Trees & Traversal',
  },
];

export function QuoteRotator() {
  const [index, setIndex] = useState(0);
  const quote = QUOTES[index];
  return (
    <div>
      <blockquote key={index} className="tp-quote">{quote.text}</blockquote>
      <div className="tp-quote-row" role="tablist" aria-label="Pattern notes">
        {QUOTES.map((q, i) => (
          <button
            key={q.by}
            type="button"
            role="tab"
            aria-selected={i === index}
            className={`tp-quote-btn${i === index ? ' active' : ''}`}
            onClick={() => setIndex(i)}
          >
            <DotMark seed={i * 3 + 1} />
            <span>
              <strong>{q.by}</strong>
              <small>intCP pattern note</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

const FAQS = [
  {
    q: 'Is this just LeetCode problems copied over?',
    a: 'The problems are familiar on purpose — the teaching is the new part. Each walkthrough starts from the thinking: the pattern it belongs to, a dry run you can watch, and only then the Java and C++ code.',
  },
  {
    q: 'Do I need an account?',
    a: 'No. Every walkthrough, animation and the playground basics work without signing in. An account adds saved problems, your Yours section, and the support inbox where you can ask us anything.',
  },
  {
    q: 'Why are the animations drawn in my browser?',
    a: 'So nothing loads slowly. The Manim scenes render live on your device — no video files to stream, nothing to buffer, and they stay sharp at any size.',
  },
  {
    q: 'Which languages are covered?',
    a: 'Java and C++ on every walkthrough today, with a full Java playground in your browser — write a complete program, feed it Scanner input, and run it right there.',
  },
  {
    q: 'What if I get stuck mid-problem?',
    a: 'That is what the hints, the dry run and the animation are for — in that order. Still stuck? Write to us from Yours and a person replies in your inbox.',
  },
];

export function FaqAccordion() {
  const [open, setOpen] = useState(0);
  return (
    <div className="tp-faq-list">
      {FAQS.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className={`tp-faq${isOpen ? ' open' : ''}`}>
            <button
              type="button"
              className="tp-faq-btn"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? -1 : i)}
            >
              <span>{item.q}</span>
              <span aria-hidden="true" className="tp-faq-icon">+</span>
            </button>
            <div className={`tp-expand${isOpen ? ' open' : ''}`} aria-hidden={!isOpen}>
              <div><p className="tp-faq-body">{item.a}</p></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}


// Automated playground demo for the limits section: a video-like loop
// solving Target Pair Match step by step (code appears, input lands,
// the dry run checks pairs, output lands). Plays only while in view;
// reduced-motion rests on the finished frame. Own code, no video file.
const PG_CODE = [
  'Scanner sc = new Scanner(System.in);',
  'int[] nums = {2, 7, 11, 15};',
  'int target = 9;',
  'for (int i = 0; i < nums.length; i++)',
  '  for (int j = i + 1; j < nums.length; j++)',
  '    if (nums[i] + nums[j] == target)',
  '      System.out.println(i + " " + j);',
];
const PG_STATUS = ['typing…', 'input ready', 'running…', 'checking pairs…', 'done ✓'];
const PG_STAGE = [0, 1, 2, 2, 3];
const PG_CELLS = ['2', '7', '11', '15'];

export function PlaygroundDemo() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0.25, rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const t = window.setTimeout(() => setStep(4), 0);
      return () => window.clearTimeout(t);
    }
    const durations = [1500, 1400, 1700, 1700, 2400];
    const t = window.setTimeout(() => {
      setStep((prev) => (prev >= 4 ? 0 : prev + 1));
    }, durations[step] ?? 1600);
    return () => window.clearTimeout(t);
  }, [inView, step]);

  const stage = PG_STAGE[step] ?? 0;

  return (
    <div ref={ref} className="tp-pg tp-reveal" role="img" aria-label="Animated playground demo solving Target Pair Match: code is typed, input is entered, pairs are checked, and the output 0 1 appears.">
      <div className="tp-pg-head">
        <span className="tp-pg-file"><i aria-hidden="true" /> Playground · TargetPairMatch.java</span>
        <span className={`tp-pg-status${step === 4 ? ' done' : step >= 2 ? ' run' : ''}`}>{PG_STATUS[step]}</span>
        <span className={`tp-pg-run${step >= 2 && step < 4 ? ' pulsing' : ''}`} aria-hidden="true">▶ Run</span>
      </div>

      <div className="tp-pg-code" aria-hidden="true">
        {PG_CODE.map((line, i) => (
          <p key={i} className={`tp-pg-line${step >= 1 && i <= step + 1 ? ' on' : ''}${i === step + 1 ? ' cur' : ''}`}>
            <span className="tp-pg-ln">{i + 1}</span>
            <code>{line}</code>
            {i === step + 1 && step < 4 ? <span className="tp-pg-caret" /> : null}
          </p>
        ))}
      </div>

      <div className="tp-pg-mid">
        <div className={`tp-pg-box${step >= 1 ? ' on' : ''}`} aria-hidden="true">
          <span className="tp-pg-boxlabel">stdin</span>
          <code>2 7 11 15 ⏎ 9</code>
        </div>
        <div className="tp-pg-box" aria-hidden="true">
          <span className="tp-pg-boxlabel">dry run</span>
          <span className="tp-pg-cells">
            {PG_CELLS.map((v, c) => (
              <span key={v} className={`tp-pg-cell${step >= 2 && c === 0 ? ' i' : ''}${step >= 3 && c === 1 ? ' j found' : ''}`}>
                {v}
              </span>
            ))}
          </span>
          <span className={`tp-pg-sum${step >= 3 ? ' on' : ''}`}>2 + 7 = 9 ✓</span>
        </div>
      </div>

      <div className={`tp-pg-out${step >= 4 ? ' on' : ''}`} aria-hidden="true">
        <span className="tp-pg-boxlabel">output</span>
        <code>{step >= 4 ? '0 1' : '·'}</code>
      </div>

      <div className="tp-pg-steps" aria-hidden="true">
        {['Hint', 'Code', 'Dry run', 'Output'].map((label, i) => (
          <span key={label} className={`tp-pg-step${i <= stage ? ' on' : ''}`}>
            <i /> {label}
          </span>
        ))}
      </div>
    </div>
  );
}

// Scroll reveals + cursor spotlight tracking for the /test pilot.
// Reveal: elements start hidden (.tp-reveal), rise once via CSS animation
// when they enter the viewport, then get .tp-done so hover transforms on
// the same element stay governed by their own short transitions.
// Spotlight: pointermove is coalesced into one rAF per frame and only
// writes --mx/--my CSS vars on the hovered .tp-glow card.
export function TpMotion() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const els = Array.from(document.querySelectorAll<HTMLElement>('.tp-reveal:not(.tp-done)'));
    let io: IntersectionObserver | null = null;
    if (reduced.matches || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('tp-done'));
    } else {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            const el = e.target as HTMLElement;
            el.addEventListener('animationend', () => el.classList.add('tp-done'), { once: true });
            el.classList.add('in');
            io?.unobserve(el);
          }
        },
        { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
      );
      els.forEach((el) => io?.observe(el));
    }

    let raf = 0;
    let px = 0;
    let py = 0;
    let target: HTMLElement | null = null;
    const onMove = (ev: PointerEvent) => {
      if (reduced.matches) return;
      px = ev.clientX;
      py = ev.clientY;
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const hit = document.elementFromPoint(px, py) as HTMLElement | null;
        const el = hit?.closest<HTMLElement>('.tp-glow') ?? null;
        if (el) target = el;
        if (target) {
          const r = target.getBoundingClientRect();
          if (r.width > 0) {
            target.style.setProperty('--mx', (((px - r.left) / r.width) * 100).toFixed(2) + '%');
            target.style.setProperty('--my', (((py - r.top) / r.height) * 100).toFixed(2) + '%');
          }
        }
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      io?.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);
  return null;
}
