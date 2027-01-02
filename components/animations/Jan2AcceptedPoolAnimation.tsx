'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'each-window-looks-back': {
    title: 'Look back nums[i], clamp at 0, sum with prefix sums',
    hint: 'The sum ending at i is pref[i+1] - pref[start].',
    steps: [
      'i=0: start=max(0,0-2)=0, window [2] sums to 2.',
      'i=1: start=0, window [2,3] sums to 5.',
      'i=2: start=1, window [3,1] sums to 4.',
      'Total: 2 + 5 + 4 = 11.',
    ],
  },
  'even-total-every-split-counts': {
    title: 'Difference parity = total parity, for every split',
    hint: 'Even total: all n-1 splits count. Odd total: none.',
    steps: [
      'Total = 10+10+3+7+6 = 36, even.',
      'Splits: 10|26=-16 and 20|16=4 — even.',
      'Splits: 23|13=10 and 30|6=24 — even.',
      'Answer: all 4 splits, n-1 = 4.',
    ],
  },
  'adjacent-digits-honest-counts': {
    title: 'Count globally, then scan pairs left to right',
    hint: 'A digit is honest when its count equals its value.',
    steps: [
      'Counts: 2 appears 2x (honest), 5 appears 2x (not), 3 appears 3x (honest).',
      'Pairs "25" and "52" fail on dishonest 5.',
      'Pair "23": digits differ, both honest.',
      'First valid pair: "23".',
    ],
  },
  'tallest-odd-smallest-even': {
    title: 'Biggest odd count minus smallest even count',
    hint: 'The two picks are independent — parity classes rule.',
    steps: [
      'Counts: a=5 (odd), b=2 (even), c=1 (odd).',
      'Max odd = 5 from a.',
      'Min even = 2 from b.',
      'Answer: 5 - 2 = 3.',
    ],
  },
  'bigger-than-distance-k-neighbours': {
    title: 'Beat both distance-k neighbours strictly',
    hint: 'Missing neighbours abstain; equal neighbours disqualify.',
    steps: [
      '3 beats its only k-neighbour 1 — good.',
      '2 fails against 5 at distance 2 — not good.',
      '5 beats 2 and 4; 4 beats 1 with no right neighbour.',
      'Good sum: 3 + 5 + 4 = 12.',
    ],
  },
};


export default function Jan2AcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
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
    if (problemSlug === 'each-window-looks-back') return ['2', '3', '1'];
    if (problemSlug === 'even-total-every-split-counts') return ['10', '10', '3', '7', '6'];
    if (problemSlug === 'adjacent-digits-honest-counts') return ['2', '5', '2', '3'];
    if (problemSlug === 'tallest-odd-smallest-even') return ['a=5', 'b=2', 'c=1'];
    return ['1', '3', '2', '1', '5', '4'];
  };

  const statusLine = (): string => {
    if (step < 0) {
      if (problemSlug === 'each-window-looks-back') return 'nums [2,3,1]: each window looks back.';
      if (problemSlug === 'even-total-every-split-counts') return '[10,10,3,7,6]: total 36 — every split?';
      if (problemSlug === 'adjacent-digits-honest-counts') return 's = "2523533": first honest pair?';
      if (problemSlug === 'tallest-odd-smallest-even') return '"aaaaabbc": tallest odd, smallest even?';
      return '[1,3,2,1,5,4], k=2: who beats distance-2?';
    }
    if (problemSlug === 'each-window-looks-back') return step >= 3 ? 'total 2+5+4 = 11' : config.steps[step];
    if (problemSlug === 'even-total-every-split-counts') return step >= 3 ? 'all splits even: answer 4' : config.steps[step];
    if (problemSlug === 'adjacent-digits-honest-counts') return step >= 3 ? 'first valid pair: "23"' : config.steps[step];
    if (problemSlug === 'tallest-odd-smallest-even') return step >= 3 ? '5 - 2 = 3' : config.steps[step];
    return step >= 3 ? 'good sum 3+5+4 = 12' : config.steps[step];
  };

  const isActive = (i: number): boolean => {
    if (problemSlug === 'bigger-than-distance-k-neighbours') return (step === 0 && i === 1) || (step === 1 && i === 2) || step >= 2;
    if (problemSlug === 'adjacent-digits-honest-counts') return step === 0 ? true : i === step + 1 || i === step + 2;
    if (problemSlug === 'each-window-looks-back') return i <= step;
    return step >= 0;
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
