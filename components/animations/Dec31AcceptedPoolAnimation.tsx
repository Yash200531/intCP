'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'distinct-layers-down-to-k': {
    title: 'Count distinct values above k — unless one sits below it',
    hint: 'Copies share one layer: duplicates never add an operation.',
    steps: [
      'Scan [5,2,5,4,5] with k = 2: nothing below k.',
      'Distinct above k: {5, 4} — the extra 5s are copies.',
      'Peel 5 to 4, then everything to 2.',
      'Answer: 2 operations.',
    ],
  },
  'hop-around-the-circle': {
    title: 'Hop from each index on the circle and copy the landing value',
    hint: 'Negative landing index? Add n once. Always read the original array.',
    steps: [
      'i=0 hops 3 right to index 3: value 1.',
      'i=1 hops 2 left, wraps to index 3: value 1.',
      'i=2 hops 1 right to index 3: value 1.',
      'i=3 hops 1 right, wraps to index 0: value 3. Answer [1,1,1,3].',
    ],
  },
  'slowest-button-press': {
    title: 'Compare each press gap; ties go to the smallest button index',
    hint: 'The first press gap is its own timestamp.',
    steps: [
      'Button 1 first press: gap 2. Champion = 1.',
      'Button 2: 5-2 = 3 beats 2.',
      'Button 3: 9-5 = 4 beats 3.',
      'Button 1 again: 15-9 = 6. Answer: 1.',
    ],
  },
  'middle-counts-double': {
    title: 'Slide a window of three: 2 x (ends) must equal the middle',
    hint: 'Double the ends instead of dividing the middle — exact for odd middles.',
    steps: [
      'Window [1,2,1]: 2x2 = 4, not 2.',
      'Window [2,1,4]: 2x6 = 12, not 1.',
      'Window [1,4,1]: 2x2 = 4, equals 4.',
      'Answer: 1 qualifying window.',
    ],
  },
  'star-center-in-two-edges': {
    title: 'Any two edges share only the center node',
    hint: 'Check the first edge candidates against the second edge only.',
    steps: [
      'First edge [1,2]: candidates 1 and 2.',
      'Second edge [2,3] contains 2, not 1.',
      'Node 2 is shared — it is in every edge.',
      'Answer: 2.',
    ],
  },
};

export default function Dec31AcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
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
    if (problemSlug === 'distinct-layers-down-to-k') return ['5', '2', '5', '4', '5'];
    if (problemSlug === 'hop-around-the-circle') return ['3', '-2', '1', '1'];
    if (problemSlug === 'slowest-button-press') return ['1@2', '2@5', '3@9', '1@15'];
    if (problemSlug === 'middle-counts-double') return ['1', '2', '1', '4', '1'];
    return ['[1,2]', '[2,3]', '[4,2]'];
  };

  const statusLine = (): string => {
    if (step < 0) {
      if (problemSlug === 'distinct-layers-down-to-k') return '[5,2,5,4,5], k = 2: how many layers?';
      if (problemSlug === 'hop-around-the-circle') return '[3,-2,1,1]: hop on the circle.';
      if (problemSlug === 'slowest-button-press') return 'events [[1,2],[2,5],[3,9],[1,15]]: who waited longest?';
      if (problemSlug === 'middle-counts-double') return '[1,2,1,4,1]: test each triple.';
      return 'edges [[1,2],[2,3],[4,2]]: who is shared?';
    }
    if (problemSlug === 'distinct-layers-down-to-k') return step >= 3 ? 'set {5, 4} size 2: answer 2' : config.steps[step];
    if (problemSlug === 'hop-around-the-circle') return step >= 3 ? 'result [1,1,1,3]: answer complete' : config.steps[step];
    if (problemSlug === 'slowest-button-press') return step >= 3 ? 'gap 6 on button 1: answer 1' : config.steps[step];
    if (problemSlug === 'middle-counts-double') return step >= 3 ? 'only [1,4,1] passes: answer 1' : config.steps[step];
    return step >= 3 ? 'shared node 2: answer 2' : config.steps[step];
  };

  const isActive = (i: number): boolean => {
    if (problemSlug === 'distinct-layers-down-to-k') return step === 0 ? i === 0 : step === 1 ? i === 0 || i === 3 : step === 2 ? i !== 1 : false;
    if (problemSlug === 'hop-around-the-circle') return i === step || i === 3;
    if (problemSlug === 'slowest-button-press') return i === step;
    if (problemSlug === 'middle-counts-double') return step === 0 ? i <= 2 : step === 1 ? i >= 1 && i <= 3 : i >= 2;
    return step < 0 ? false : step >= 3 ? true : i === step;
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
