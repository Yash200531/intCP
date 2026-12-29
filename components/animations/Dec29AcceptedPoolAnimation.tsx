'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'smallest-digits-key': {
    title: 'Pad to four digits, then take the smallest digit in each place',
    hint: 'Leading zeroes are real digits after padding — they usually win the minimum.',
    steps: [
      'Place 1000: digits 0, 0, 1 give min 0.',
      'Place 100: digits 0, 0, 0 give min 0.',
      'Place 10: digits 0, 1, 0 give min 0.',
      'Place 1: digits 1, 0, 0 give min 0. Answer: 0.',
    ],
  },
  'date-turned-to-binary': {
    title: 'Slice the fixed-width date, parse each piece, convert to binary',
    hint: 'Parsing "02" gives 2, so the binary form has no leading zeroes.',
    steps: [
      'Year 2080 becomes 100000100000.',
      'Month 02 becomes 2, then binary 10.',
      'Day 29 becomes 11101.',
      'Joined: 100000100000-10-11101.',
    ],
  },
  'smallest-bitwise-predecessor': {
    title: 'Scan x upward: the first x with x | (x+1) equal to the target is the minimum',
    hint: 'Targets are at most 1000, so the scan is fast and minimality is automatic.',
    steps: [
      'Target 7, x = 0: 0 | 1 = 1, too small.',
      'x = 1 and x = 2 both give 3.',
      'x = 3: 3 | 4 = 7 — first hit, stop.',
      'Answer for 7 is 3; target 2 has no hit, so -1.',
    ],
  },
  'even-odd-digit-balance': {
    title: 'Route each digit by index parity into two running sums',
    hint: 'Index 0 is even. Compare the two sums only at the end.',
    steps: [
      'Even indices: 2 + 1 + 3 builds to 6.',
      'Odd indices: 4 + 2 builds to 6.',
      'Both piles fill in a single pass.',
      '6 == 6. Answer: true.',
    ],
  },
  'lights-to-cover-the-road': {
    title: 'Mark existing light, then cover the first dark spot as far right as possible',
    hint: 'A bulb placed at i + 1 covers everything a bulb at i would on the right side.',
    steps: [
      'Existing bulb at 3 lights positions 1 to 4.',
      'First dark spot is 0, so place a bulb at 1.',
      'It lights 0, 1 and 2 — the gap is covered.',
      'Every position is lit. Answer: 1 added bulb.',
    ],
  },
};

export default function Dec29AcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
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
    if (problemSlug === 'smallest-digits-key') return ['0001', '0010', '1000'];
    if (problemSlug === 'date-turned-to-binary') return ['2080', '02', '29'];
    if (problemSlug === 'smallest-bitwise-predecessor') return ['x=0 → 1', 'x=1 → 3', 'x=2 → 3', 'x=3 → 7'];
    if (problemSlug === 'even-odd-digit-balance') return ['2', '4', '1', '2', '3'];
    return ['0', '0', '0', '2', '0'];
  };

  const statusLine = (): string => {
    if (step < 0) {
      if (problemSlug === 'smallest-digits-key') return '1, 10, 1000 padded: what is the key?';
      if (problemSlug === 'date-turned-to-binary') return '2080-02-29: slice, parse, convert.';
      if (problemSlug === 'smallest-bitwise-predecessor') return 'target 7: scan x upward from 0.';
      if (problemSlug === 'even-odd-digit-balance') return '24123: evens vs odds.';
      return '[0,0,0,2,0]: what is already lit?';
    }
    if (problemSlug === 'smallest-digits-key') return step >= 3 ? 'every column minimum is 0: answer 0' : `column ${step + 1}: minimum 0 so far`;
    if (problemSlug === 'date-turned-to-binary') return step >= 3 ? 'joined with dashes: 100000100000-10-11101' : config.steps[step];
    if (problemSlug === 'smallest-bitwise-predecessor') return step >= 2 ? 'first hit at x = 3: answer 3 for target 7' : config.steps[step];
    if (problemSlug === 'even-odd-digit-balance') return step >= 3 ? '6 == 6: balanced, answer true' : config.steps[step];
    return step >= 2 ? 'gap covered by one bulb at position 1' : config.steps[step];
  };

  const isActive = (i: number): boolean => {
    if (problemSlug === 'smallest-bitwise-predecessor') return step === i;
    if (problemSlug === 'even-odd-digit-balance') return step === 0 ? i % 2 === 0 : step === 1 ? i % 2 === 1 : false;
    if (problemSlug === 'lights-to-cover-the-road') return step === 0 ? i === 3 : step >= 1 ? i === 1 : false;
    return step === i;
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
