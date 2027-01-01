'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'lift-each-column-into-order': {
    title: 'Lift a cell only until it beats the one above',
    hint: 'Write the lift back — it becomes the floor for the next row.',
    steps: [
      'Column 0 is [3,1,3,0]: the top 3 stays.',
      '1 must beat 3: lift to 4 (+3).',
      '3 must beat 4: lift to 5 (+2).',
      '0 must beat 5: lift to 6 (+6). Column 1 adds 4. Answer: 15.',
    ],
  },
  'one-star-two-anchors': {
    title: 'Split at the star: find left anchor, then right anchor after it',
    hint: 'The right anchor may only start after the left anchor ends.',
    steps: [
      'Split "ee*e" at the star: left "ee", right "e".',
      'Left anchor "ee" found at index 1.',
      'Right anchor "e" searched from index 3 — found at 7.',
      'Star covers "tcod": substring "eetcode" matches. Answer: true.',
    ],
  },
  'when-product-meets-lcm': {
    title: 'A subarray counts when prod equals lcm × gcd',
    hint: '1s change nothing — they only extend a valid window.',
    steps: [
      'Subarray [1,2,1,1,1]: prod = 2.',
      'gcd = 1, lcm = 2.',
      '2 == lcm × gcd = 2 × 1 — valid, length 5.',
      'No valid subarray is longer. Answer: 5.',
    ],
  },
  'zigzag-every-other-skipped': {
    title: 'Zigzag order, keep every other — the toggle never resets',
    hint: 'Row direction alternates; the keep/skip toggle runs across rows.',
    steps: [
      'Row 0 left to right: keep 1, skip 2, keep 3.',
      'Row 1 right to left visits 6,5,4: toggle still off, keep only 5.',
      'Row 2: keep 7, skip 8, keep 9.',
      'Answer: [1,3,5,7,9].',
    ],
  },
  'around-the-circle-biggest-jump': {
    title: 'n elements on a circle have n adjacent pairs',
    hint: 'The wrap pair (last, first) is a first-class pair.',
    steps: [
      '|1 - 2| = 1.',
      '|2 - 4| = 2.',
      'Wrap pair |4 - 1| = 3 — last and first are neighbours.',
      'Answer: 3.',
    ],
  },
};

export default function Jan1AcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
  const config = INFO[problemSlug];
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [showInsight, setShowInsight] = useState(false);

  useEffect(() => () => { timelineRef.current?.kill(); }, []);

  const play = useCallback(() => {
    if (!config || playing) return;
    timelineRef.current?.kill();
    setPlaying(true); setStep(-1); setShowInsight(false);
    const timeline = gsap.timeline({ onComplete: () => setPlaying(false) });
    timeline.timeScale(speed);
    timelineRef.current = timeline;
    config.steps.forEach((_, index) => {
      timeline.call(() => setStep(index));
      timeline.to({}, { duration: 0.9 });
    });
    timeline.call(() => setShowInsight(true));
  }, [config, playing, speed]);

  const changeSpeed = useCallback((next: Speed) => {
    setSpeed(next);
    timelineRef.current?.timeScale(next);
  }, []);

  const reset = useCallback(() => {
    timelineRef.current?.kill();
    timelineRef.current = null;
    setStep(-1); setPlaying(false); setShowInsight(false);
  }, []);

  if (!config) return null;

  const chip = (active: boolean, done: boolean) => `rounded border px-3 py-2 font-mono text-sm font-bold transition-colors ${active ? 'border-green-500 bg-green-100 text-green-900' : done ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-[var(--hairline)] bg-canvas text-[var(--ink)]'}`;

  const chipsFor = (): string[] => {
    if (problemSlug === 'lift-each-column-into-order') return ['3', '1', '3', '0'];
    if (problemSlug === 'one-star-two-anchors') return ['ee', '*', 'e'];
    if (problemSlug === 'when-product-meets-lcm') return ['1', '2', '1', '1', '1'];
    if (problemSlug === 'zigzag-every-other-skipped') return ['1', '2', '3', '6', '5', '4', '7', '8', '9'];
    return ['1', '2', '4'];
  };

  const statusLine = (): string => {
    if (step < 0) {
      if (problemSlug === 'lift-each-column-into-order') return 'grid [[3,2],[1,3],[3,4],[0,1]]: lift each column.';
      if (problemSlug === 'one-star-two-anchors') return 's = "leetcode", p = "ee*e": does it match?';
      if (problemSlug === 'when-product-meets-lcm') return '[1,2,1,2,1,1,1]: longest prod == lcm × gcd?';
      if (problemSlug === 'zigzag-every-other-skipped') return '3×3 grid: zigzag, keep every other.';
      return '[1,2,4] on a circle: biggest jump?';
    }
    if (problemSlug === 'lift-each-column-into-order') return step >= 3 ? 'col 0 costs 11, col 1 costs 4: answer 15' : config.steps[step];
    if (problemSlug === 'one-star-two-anchors') return step >= 3 ? 'substring "eetcode" matches: true' : config.steps[step];
    if (problemSlug === 'when-product-meets-lcm') return step >= 3 ? 'length 5 is the longest valid: answer 5' : config.steps[step];
    if (problemSlug === 'zigzag-every-other-skipped') return step >= 3 ? 'result [1,3,5,7,9]: answer complete' : config.steps[step];
    return step >= 3 ? 'wrap pair wins: answer 3' : config.steps[step];
  };

  const isActive = (i: number): boolean => {
    if (problemSlug === 'lift-each-column-into-order') return i === step;
    if (problemSlug === 'one-star-two-anchors') return step === 0 ? true : step === 1 ? i === 0 : step === 2 ? i === 2 : i === 1;
    if (problemSlug === 'when-product-meets-lcm') return step >= 0;
    if (problemSlug === 'zigzag-every-other-skipped') return step === 0 ? i <= 2 : step === 1 ? i >= 3 && i <= 5 : true;
    return step === 0 ? i <= 1 : step === 1 ? i >= 1 : true;
  };

  return (
    <div className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">{config.title}</span>
          <div className="mt-3 rounded-lg border border-[var(--hairline)] bg-canvas-parchment p-4">
            <div className="space-y-3 text-center">
              <div className="flex flex-wrap justify-center gap-2">{chipsFor().map((v, i) => <span key={`${v}-${i}`} className={chip(isActive(i), step > 0 && !isActive(i) && i < chipsFor().length - 1)}>{v}</span>)}</div>
              <p className="font-mono text-sm">{statusLine()}</p>
            </div>
          </div>
          <p className="mt-2 font-mono text-xs text-[var(--ink-muted-80)]">{config.hint}</p>
        </div>
        <p aria-live="polite" className="min-h-[36px] font-mono text-xs text-[var(--ink-muted-80)]">{step >= 0 ? config.steps[step] : 'Press Play to trace the example.'}</p>
        {showInsight && <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800"><strong>One small rule drives the solution.</strong></div>}
      </div>
      <div className="gsap-controls">
        <button onClick={play} disabled={playing} aria-label="Play animation">▶ Play</button>
        <button onClick={reset} aria-label="Reset animation">↺ Reset</button>
        <div className="ml-auto flex items-center gap-1">{([0.5, 1, 2] as Speed[]).map((rate) => <button key={rate} onClick={() => changeSpeed(rate)} className={speed === rate ? 'active' : ''} aria-label={`Set speed to ${rate}x`}>{rate}x</button>)}</div>
      </div>
    </div>
  );
}
