'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'bst-pair-to-target': {
    title: 'Check the complement k - v among values seen',
    hint: 'Check before adding, so a node never pairs with itself.',
    steps: ['k = 9. Visit 5: needs 4. Seen = {5}.', 'Visit 3: needs 6. Seen = {5, 3}.', 'Visit 2, then 4: complements 7 and 5 — 5 is seen, a pair exists.', 'Answer: true (for example 3 + 6 = 9 also reaches the pair).'],
  },
  'common-words-smallest-index-sum': {
    title: 'Index the first list, then scan the second',
    hint: 'A smaller sum replaces the answer; a tie extends it.',
    steps: ['Map list 1: Shogun to 0, Tapioca Express to 1, Burger King to 2, KFC to 3.', 'KFC in list 2: sum = 3 + 0 = 3. Best = 3.', 'Shogun: sum = 0 + 1 = 1. New best, answer resets to [Shogun].', 'Burger King: sum = 2 + 2 = 4, worse. Answer stays ["Shogun"].'],
  },
  'meeting-point-of-two-chains': {
    title: 'Swap heads when a pointer falls off',
    hint: 'Both pointers travel the same total distance.',
    steps: ['A walks 4, 1, then the shared 8, 4, 5 tail.', 'B walks 5, 6, 1, then joins at 8.', 'A pointer restarts at headB after null; B pointer restarts at headA.', 'Both land on node 8 together. Answer: 8.'],
  },
  'all-root-to-leaf-routes': {
    title: 'Carry the partial path down to a leaf',
    hint: 'Only a leaf completes and stores a path.',
    steps: ['Root 1: path "1". Descend left and right.', 'Node 2: path "1->2". Its right child is 5.', 'Leaf 5: store "1->2->5".', 'Leaf 3: store "1->3". Answer: both paths.'],
  },
  'first-faulty-release': {
    title: 'Binary search the good/bad boundary',
    hint: 'Bad middle: hi = mid. Good middle: lo = mid + 1.',
    steps: ['Range [1, 5]: test mid = 3. It is good.', 'Boundary is after 3: range becomes [4, 5].', 'Test mid = 4. It is bad: range becomes [4, 4].', 'lo meets hi at 4. Answer: 4, in 2 tests.'],
  },
};

export default function Dec23AcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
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
            {problemSlug === 'bst-pair-to-target' && (
              <div className="flex flex-wrap justify-center gap-2">{[5, 3, 2, 4, 6, 7].map((v) => <span key={v} className={chip(step >= 3 && (v === 3 || v === 6), step >= 2 && (v === 4 || v === 5))}>{v}</span>)}<p className="basis-full text-center font-mono text-sm">k = 9 · pair found: {step >= 3 ? '3 + 6 = 9' : step >= 2 ? '4 + 5 = 9' : '—'}</p></div>
            )}
            {problemSlug === 'common-words-smallest-index-sum' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{['Shogun', 'Tapioca Express', 'Burger King', 'KFC'].map((w) => <span key={w} className={chip(step >= 2 && w === 'Shogun', step >= 1 && w === 'KFC')}>{w}</span>)}</div>
                <div className="flex flex-wrap justify-center gap-2">{['KFC', 'Shogun', 'Burger King'].map((w) => <span key={w} className={chip(step >= 2 && w === 'Shogun', step >= 1 && w === 'KFC')}>{w}</span>)}</div>
                <p className="font-mono text-sm">best sum: {step >= 2 ? '1 (Shogun)' : step >= 1 ? '3 (KFC)' : '—'}</p>
              </div>
            )}
            {problemSlug === 'meeting-point-of-two-chains' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[4, 1, 8, 4, 5].map((v, i) => <span key={`a${i}`} className={chip(step >= 3 && v === 8 && i === 2, step >= 1 && i >= 2)}>{v}</span>)}</div>
                <div className="flex flex-wrap justify-center gap-2">{[5, 6, 1].map((v, i) => <span key={`b${i}`} className={chip(false, step >= 1)}>{v}</span>)}{step >= 1 && <span className="font-mono text-sm self-center">→ joins at 8</span>}</div>
              </div>
            )}
            {problemSlug === 'all-root-to-leaf-routes' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[1, 2, 3, 5].map((v) => <span key={v} className={chip(step >= 2 && v === 5, step >= 1)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? '"1->2->5" and "1->3"' : step >= 2 ? '"1->2->5"' : 'paths appear at leaves'}</p>
              </div>
            )}
            {problemSlug === 'first-faulty-release' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[1, 2, 3, 4, 5].map((v) => <span key={v} className={chip(step >= 3 && v === 4, step >= 1 && v >= 4)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'first bad: 4' : step >= 1 ? 'range narrowed to [4, 5]' : step >= 0 ? 'testing mid = 3 (good)' : 'range [1, 5]'}</p>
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
