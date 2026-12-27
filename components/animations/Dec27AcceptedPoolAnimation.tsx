'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'alternating-lights-in-a-circle': {
    title: 'Three in a row on a circle: the middle must differ from both neighbours',
    hint: 'The circle wraps: the last two starts use tiles from the beginning again.',
    steps: [
      '(0,1,0) alternates. Count = 1.',
      '(1,0,0) and (0,0,1) have equal neighbours. No count.',
      'Wrap start: (0,1,0) through index 0. Count = 2.',
      'Wrap start: (1,0,1) through the start. Answer: 3.',
    ],
  },
  'pair-the-ends-smallest-average': {
    title: 'Sort once, then the smallest and largest left are always the two ends',
    hint: 'Each round pairs the ends and moves both pointers one step inward.',
    steps: [
      'Sorted: [1,3,4,4,7,8,13,15]. Pair 1 + 15: average 8.',
      'Pair 3 + 13: average 8. Smallest stays 8.',
      'Pair 4 + 8: average 6. Smallest becomes 6.',
      'Pair 4 + 7: average 5.5. Answer: 5.5.',
    ],
  },
  'one-step-to-divisible-by-three': {
    title: 'Only the remainder matters: 1 steps down, 2 steps up, 0 is done',
    hint: 'Every non-multiple is exactly one operation away, in the short direction.',
    steps: [
      '1 % 3 = 1: step down to 0. Operations = 1.',
      '2 % 3 = 2: step up to 3. Operations = 2.',
      '3 % 3 = 0: already divisible. Operations stays 2.',
      '4 % 3 = 1: step down to 3. Answer: 3 operations.',
    ],
  },
  'good-pairs-across-two-arrays': {
    title: 'Every index pair gets one divisibility test against nums2 times k',
    hint: 'At most 50 by 50 pairs, so checking them all is the intended plan.',
    steps: [
      'a = 1: divisible by 1 only. Good = 1.',
      'a = 3: divisible by 1 and 3. Good = 3.',
      'a = 4: divisible by 1 and 4. Good = 5.',
      'Answer: 5 good pairs.',
    ],
  },
  'bouncing-ball-in-a-queue': {
    title: 'A round trip takes 2 × (n − 1) seconds and restores the start',
    hint: 'Reduce k by the period first; on the way back, mirror the step.',
    steps: [
      'n = 3, so the period is 4: 0 → 1 → 2 → 1 → 0.',
      'k = 5 reduces to step 5 % 4 = 1.',
      'Step 1 is on the rightward trip: child 1.',
      'Answer: 1.',
    ],
  },
};

export default function Dec27AcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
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
            {problemSlug === 'alternating-lights-in-a-circle' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[0, 1, 0, 0, 1].map((v, i) => <span key={i} className={chip(step >= 2 && i <= 1, step >= 0)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'wrap triples count too: answer 3' : step >= 2 ? '(0,1,0) wrapping past the end' : step >= 1 ? '(1,0,0) and (0,0,1) fail' : step >= 0 ? '(0,1,0) alternates' : 'colors = [0,1,0,0,1] on a circle'}</p>
              </div>
            )}
            {problemSlug === 'pair-the-ends-smallest-average' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[1, 3, 4, 4, 7, 8, 13, 15].map((v, i) => <span key={i} className={chip(step >= 0 && (i <= step || i >= 7 - step), step >= 1)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'pair 4 + 7: average 5.5 is smallest' : step >= 2 ? 'pair 4 + 8: average 6' : step >= 1 ? 'pair 3 + 13: average 8' : step >= 0 ? 'pair 1 + 15: average 8' : 'sort, then pair the ends inward'}</p>
              </div>
            )}
            {problemSlug === 'one-step-to-divisible-by-three' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[1, 2, 3, 4].map((v, i) => <span key={i} className={chip(step === i, step > i)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? '4 steps down to 3: answer 3' : step >= 2 ? '3 is already divisible' : step >= 1 ? '2 steps up to 3' : step >= 0 ? '1 steps down to 0' : 'one operation per non-multiple'}</p>
              </div>
            )}
            {problemSlug === 'good-pairs-across-two-arrays' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[1, 3, 4].map((v, i) => <span key={i} className={chip(step === i, step > i)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 2 ? 'a = 4: pairs with 1 and 4 — good = 5' : step >= 1 ? 'a = 3: pairs with 1 and 3 — good = 3' : step >= 0 ? 'a = 1: pairs with 1 only — good = 1' : 'nums1 = [1,3,4], nums2 = [1,3,4], k = 1'}</p>
              </div>
            )}
            {problemSlug === 'bouncing-ball-in-a-queue' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{['0 → 1', '1 → 2', '2 → 1', '1 → 0', '0 → 1'].map((v, i) => <span key={i} className={chip(step >= 3 && i === 4, step >= i)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'after 5 passes: child 1' : step >= 2 ? '5 % 4 = 1 on the rightward trip' : step >= 1 ? 'period = 2 × (3 − 1) = 4' : step >= 0 ? 'the ball bounces at both ends' : 'n = 3, k = 5: who holds the ball?'}</p>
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
