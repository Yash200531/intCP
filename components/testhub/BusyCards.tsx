'use client';

import { useState, type CSSProperties, type PointerEvent } from 'react';

// The four "handles the hard part" boxes on /test. Each box carries a
// large filled dark visual panel whose dot-matrix scene matches the box
// topic (reference treatment: caption inside the panel, dots fill it).
// Scenes rest still and only play while the box is hovered, focused, or
// tapped (touch toggles .is-playing). Motion is color/transform only,
// contained inside the panel, nothing overlaps the heading below.

function seeded(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function DotRow({
  count,
  delayBase,
  delayStep = 24,
  size,
}: {
  count: number;
  delayBase: number;
  delayStep?: number;
  size?: number;
}) {
  return (
    <span className="tp-dotrow" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="tp-dot"
          style={
            {
              '--d': `${delayBase + i * delayStep}ms`,
              ...(size ? { width: size, height: size } : {}),
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

function Scene({ caption, children, label }: { caption: string; children: React.ReactNode; label: string }) {
  return (
    <div className="tp-scene" role="img" aria-label={label}>
      <span className="tp-scene-cap" aria-hidden="true">
        <i /> {caption}
      </span>
      {children}
    </div>
  );
}

// 1 — Reads the problem first: statement lines light up as they are read,
// then the example cells that answer light.
function ReadScene() {
  const cells = ['2', '7', '11', '15'];
  return (
    <Scene caption="target = 9 · why? 2 + 7 = 9" label="Animated example: reading a problem first, lines lighting up and the matching cells highlighted.">
      <div className="tp-read">
        {[24, 24, 24, 15, 20].map((n, r) => (
          <DotRow key={r} count={n} delayBase={r * 180} />
        ))}
        <div className="tp-read-cells" aria-hidden="true">
          {cells.map((v, c) => (
            <span key={v} className={`tp-cell${c < 2 ? ' tp-cell-lit' : ''}`} style={{ '--d': `${760 + c * 220}ms` } as CSSProperties}>
              <span className="tp-cell-dots">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className="tp-dot" />
                ))}
              </span>
              <small>{v}</small>
            </span>
          ))}
        </div>
      </div>
    </Scene>
  );
}

// 2 — Draws the dry run: bars of dots build, lo/hi pointers walk inward.
function DryScene() {
  const bars = [3, 5, 7, 4, 6, 8, 5];
  return (
    <Scene caption="lo → ······· ← hi" label="Animated dry run: dot bars building while two pointers move inward.">
      <div className="tp-dry">
        <div className="tp-dry-bars" aria-hidden="true">
          {bars.map((hgt, c) => (
            <span key={c} className="tp-bar">
              {Array.from({ length: hgt }, (_, r) => (
                <span
                  key={r}
                  className="tp-dot"
                  style={{ '--d': `${c * 90 + (hgt - 1 - r) * 110}ms` } as CSSProperties}
                />
              ))}
            </span>
          ))}
        </div>
        <div className="tp-dry-window" aria-hidden="true">
          <span className="tp-ptr tp-ptr-lo">lo →</span>
          <span className="tp-win-dots">
            {Array.from({ length: 16 }, (_, i) => (
              <span key={i} className="tp-dot" />
            ))}
          </span>
          <span className="tp-ptr tp-ptr-hi">← hi</span>
        </div>
      </div>
    </Scene>
  );
}

// 3 — Then shows the code: dot lines type on, line by line.
function CodeScene() {
  const lines = [26, 17, 22, 13];
  return (
    <Scene caption="Java + C++ · line by line" label="Animated code: lines of dots typing on one by one.">
      <div className="tp-code">
        {lines.map((n, l) => (
          <span key={l} className="tp-code-line">
            <DotRow count={n} delayBase={l * 300} delayStep={30} size={7} />
            {l === lines.length - 1 ? <span className="tp-caret" aria-hidden="true" /> : null}
          </span>
        ))}
      </div>
    </Scene>
  );
}

// 4 — Names the pattern: scattered dots file themselves into neat
// collection blocks.
function PatternScene({ walkthroughCount, collectionCount }: { walkthroughCount: number; collectionCount: number }) {
  const dots = Array.from({ length: 72 }, (_, i) => {
    const block = i % 3;
    const idx = Math.floor(i / 3);
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const hx = 10 + block * 30 + col * 6.5;
    const hy = 22 + row * 16;
    const rx = 4 + seeded(i * 3 + 1) * 90;
    const ry = 16 + seeded(i * 5 + 2) * 76;
    return { i, rx, ry, hx, hy };
  });
  return (
    <Scene
      caption={`Hash Maps & Counting · ${walkthroughCount} filed`}
      label={`Animated pattern filing: scattered dots grouping into ${collectionCount} collection blocks.`}
    >
      <div className="tp-pattern" aria-hidden="true">
        {dots.map((d) => (
          <span
            key={d.i}
            className="tp-dot tp-pattern-dot"
            style={
              {
                left: `${d.rx}%`,
                top: `${d.ry}%`,
                '--hx': `${d.hx}%`,
                '--hy': `${d.hy}%`,
                '--d': `${d.i * 14}ms`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </Scene>
  );
}

const CARDS = [
  {
    title: 'Reads the problem first',
    body: 'Examples, constraints and the trap doors — before a single line of solution.',
  },
  {
    title: 'Draws the dry run',
    body: 'Each idea moves on screen, step by step, in an animation rendered live in your browser.',
  },
  {
    title: 'Then shows the code',
    body: 'Java and C++ side by side, with the reasoning attached to the lines that matter.',
  },
  {
    title: 'Names the pattern',
    body: 'Every problem files itself under its collection, so the next one feels familiar.',
  },
];

export default function BusyCards({
  walkthroughCount,
  collectionCount,
}: {
  walkthroughCount: number;
  collectionCount: number;
}) {
  const [playing, setPlaying] = useState<number | null>(null);

  const onPointerDown = (e: PointerEvent<HTMLElement>, i: number) => {
    // Touch/pen taps toggle; mouse uses hover directly.
    if (e.pointerType === 'mouse') return;
    setPlaying((prev) => (prev === i ? null : i));
  };

  const visuals = [
    <ReadScene key="read" />,
    <DryScene key="dry" />,
    <CodeScene key="code" />,
    <PatternScene key="pattern" walkthroughCount={walkthroughCount} collectionCount={collectionCount} />,
  ];

  return (
    <div className="tp-cards-2x2">
      {CARDS.map((card, i) => (
        <article
          key={card.title}
          className={`tp-busy-card tp-glow${playing === i ? ' is-playing' : ''}`}
          tabIndex={0}
          onPointerDown={(e) => onPointerDown(e, i)}
          onBlur={() => setPlaying((prev) => (prev === i ? null : prev))}
        >
          <div className="tp-busy-visual">{visuals[i]}</div>
          <div className="tp-busy-body">
            <h3>{card.title}</h3>
            <p>{card.body}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
