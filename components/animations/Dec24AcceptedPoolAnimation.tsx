'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'string-pair-mirrors': {
    title: 'Remember waiting words until their mirror arrives',
    hint: 'A match removes the waiting word, so it cannot pair twice.',
    steps: [
      '"cd" waits. Its mirror "dc" has not arrived yet.',
      '"ac" waits too. Waiting = {"cd", "ac"}.',
      '"dc" mirrors waiting "cd": pair 1 is formed.',
      '"ca" mirrors waiting "ac": pair 2 is formed. "zz" waits alone.',
    ],
  },
  'lift-both-ends': {
    title: 'Move x down and num up until they meet',
    hint: 'Using all t operations raises the possible starting x by 2 each time.',
    steps: [
      'Start with num = 4 and t = 1. Try the largest x, which is 6.',
      'Decrease x: 6 becomes 5.',
      'At the same time increase num: 4 becomes 5. They meet.',
      'Formula: starting x = num + 2t. For 3 and 2, that is 7.',
    ],
  },
  'target-hours-tally': {
    title: 'Count every hour value that reaches the target',
    hint: 'At least means greater than or equal to, so equality counts.',
    steps: [
      'Target is 2. Hours 0 and 1 are below it, so the count stays 0.',
      'Hour 2 meets the target exactly. Count = 1.',
      'Hour 3 is above the target. Count = 2.',
      'Hour 4 is above the target. Count = 3.',
    ],
  },
  'half-sum-symmetric-integers': {
    title: 'Compare the left-half digit sum with the right half',
    hint: 'Equal sums count; the digits themselves do not need to mirror.',
    steps: [
      '1203: left 1 + 2 = 3, right 0 + 3 = 3. Count it.',
      '1212: left 1 + 2 = 3, right 1 + 2 = 3. Count it.',
      '1221: left 1 + 2 = 3, right 2 + 1 = 3. Count it.',
      '1230: left 1 + 2 = 3, right 3 + 0 = 3. Answer: 4.',
    ],
  },
  'set-bit-index-sum': {
    title: 'Test the index in binary, then add its value',
    hint: 'Index 0 has zero set bits, so it only counts when k is 0.',
    steps: [
      'Indices 0, 1, 2, 3, 4 in binary: 0, 1, 10, 11, 100.',
      'With k = 1, indices 1 passes. Running sum = 10.',
      'Indices 2 also passes. Running sum = 10 + 1 = 11.',
      'Index 4 passes too. Answer: 10 + 1 + 2 = 13.',
    ],
  },
};

export default function Dec24AcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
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

  return (
    <div className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">{config.title}</span>
          <div className="mt-3 rounded-lg border border-[var(--hairline)] bg-canvas-parchment p-4">
            {problemSlug === 'string-pair-mirrors' && (
              <div className="flex flex-wrap justify-center gap-2">{['cd', 'ac', 'dc', 'ca', 'zz'].map((w) => <span key={w} className={chip(step >= 3 && (w === 'dc' || w === 'ca'), step >= 1 && (w === 'cd' || w === 'ac'))}>{w}</span>)}<p className="basis-full text-center font-mono text-sm">pairs: {step >= 3 ? '2 (cd-dc, ac-ca)' : step >= 2 ? '1' : step >= 0 ? 'waiting for mirrors' : '—'}</p></div>
            )}
            {problemSlug === 'lift-both-ends' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2"><span className={chip(step >= 3, step >= 1)}>x = {step >= 1 ? '5' : '6'}</span><span className={chip(step >= 3, step >= 2)}>num = {step >= 2 ? '5' : '4'}</span></div>
                <p className="font-mono text-sm">{step >= 3 ? 'answer = num + 2t = 3 + 4 = 7 for the second example' : step >= 2 ? 'they meet at 5' : 'one operation: x down, num up'}</p>
              </div>
            )}
            {problemSlug === 'target-hours-tally' && (
              <div className="flex flex-wrap justify-center gap-2">{[0, 1, 2, 3, 4].map((h) => <span key={h} className={chip(step >= 3 && h >= 2, step >= 1 && h >= 2)}>{h}</span>)}<p className="basis-full text-center font-mono text-sm">target = 2 · count: {step >= 3 ? '3' : step >= 2 ? '2' : step >= 1 ? '1' : '—'}</p></div>
            )}
            {problemSlug === 'half-sum-symmetric-integers' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{['1203', '1212', '1221', '1230'].map((n, i) => <span key={n} className={chip(step >= 3, step >= i)}>{n}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'all four balance: 3 = 3' : step >= 0 ? 'left half 1 + 2 = 3, right half must also be 3' : 'range 1200 to 1230'}</p>
              </div>
            )}
            {problemSlug === 'set-bit-index-sum' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={chip(step >= 1 && i !== 0 && i !== 3, step >= 1)}>{i}</span>)}</div>
                <p className="font-mono text-sm">binary: 0, 1, 10, 11, 100 · sum: {step >= 3 ? '13' : step >= 2 ? '11' : step >= 1 ? '10' : '—'}</p>
              </div>
            )}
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
