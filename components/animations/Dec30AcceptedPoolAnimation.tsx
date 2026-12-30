'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'twin-increasing-blocks': {
    title: 'Count the current increasing run and the run before it',
    hint: 'Equal neighbours break a run: strictly increasing means > only.',
    steps: [
      'Run 2,5,7,8,9 grows to length 5; 5/2 = 2 < k = 3.',
      'Drop to 2 saves previous = 5 and restarts current = 1.',
      'New run 2,3,4 climbs to length 3.',
      'min(5, 3) = 3 >= k. Answer: true.',
    ],
  },
  'bouncing-zero-counter': {
    title: 'At each zero, compare the sums on its left and right',
    hint: 'Equal sides: +2. Gap of 1: +1. Wider gap: +0.',
    steps: [
      'Total is 6. Index 1 zero: left 1 vs right 5 — gap 4.',
      'Index 3 zero: left 3 vs right 3 — exactly equal.',
      'Equal sides allow both starting directions.',
      'Answer: 2 valid choices.',
    ],
  },
  'ten-down-to-one': {
    title: 'Play the forced takes 10, 9, 8... and see who gets stuck',
    hint: 'Nobody chooses a move size: it drops by 1 every turn.',
    steps: [
      'n = 12. Alice must take 10 — 2 stones remain.',
      'Bob needs 9, but only 2 stones are left.',
      'Bob cannot move, so he loses.',
      'Answer: true.',
    ],
  },
  'next-all-ones-number': {
    title: 'All-ones numbers are powers of two minus one',
    hint: 'Grow the power of two while its minus-one is still below n.',
    steps: [
      'Candidates 1, 3, 7 in binary: 1, 11, 111 — all below 10.',
      'Next power of two is 16; 16 - 1 = 15 reaches n.',
      '15 in binary is 1111 — every bit set.',
      'Answer: 15.',
    ],
  },
  'kth-lonely-string': {
    title: 'Count every string, then scan in order for count = 1',
    hint: 'Ranking follows array order, not hash-map order.',
    steps: [
      'Counts: d = 1, b = 2, c = 2, a = 1.',
      'Scan: d passes (1st distinct), k falls to 1.',
      'b and c repeat, so they are skipped.',
      'a passes: k hits 0. Answer: "a".',
    ],
  },
};

export default function Dec30AcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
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
    if (problemSlug === 'twin-increasing-blocks') return ['2', '5', '7', '8', '9', '2', '3', '4'];
    if (problemSlug === 'bouncing-zero-counter') return ['1', '0', '2', '0', '3'];
    if (problemSlug === 'ten-down-to-one') return ['10', '9', '2 left'];
    if (problemSlug === 'next-all-ones-number') return ['1', '3', '7', '15'];
    return ['d', 'b', 'c', 'b', 'c', 'a'];
  };

  const statusLine = (): string => {
    if (step < 0) {
      if (problemSlug === 'twin-increasing-blocks') return '[2,5,7,8,9,2,3,4]: find twin blocks, k = 3.';
      if (problemSlug === 'bouncing-zero-counter') return '[1,0,2,0,3]: which zeros balance?';
      if (problemSlug === 'ten-down-to-one') return 'n = 12: Alice takes 10 first.';
      if (problemSlug === 'next-all-ones-number') return 'n = 10: climb the all-ones ladder.';
      return 'arr [d,b,c,b,c,a], k = 2: who is lonely?';
    }
    if (problemSlug === 'twin-increasing-blocks') return step >= 3 ? 'min(previous, current) = 3 >= k: answer true' : config.steps[step];
    if (problemSlug === 'bouncing-zero-counter') return step >= 3 ? 'only index 3 balances: answer 2' : config.steps[step];
    if (problemSlug === 'ten-down-to-one') return step >= 2 ? 'Bob is stuck at take 9: answer true' : config.steps[step];
    if (problemSlug === 'next-all-ones-number') return step >= 3 ? '15 = 1111 in binary: answer 15' : config.steps[step];
    return step >= 3 ? 'k spent at a: answer "a"' : config.steps[step];
  };

  const isActive = (i: number): boolean => {
    if (problemSlug === 'twin-increasing-blocks') return step === 0 ? i < 5 : step === 1 ? i === 5 : i >= 5;
    if (problemSlug === 'bouncing-zero-counter') return step === 0 ? i === 1 : i === 3;
    if (problemSlug === 'ten-down-to-one') return step === 0 ? i === 0 : step === 1 ? i === 1 : i === 2;
    if (problemSlug === 'next-all-ones-number') return step >= 3 ? i === 3 : step === i;
    return step === 1 ? i === 0 : step === 2 ? i === 1 || i === 2 : step >= 3 ? i === 5 : false;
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
