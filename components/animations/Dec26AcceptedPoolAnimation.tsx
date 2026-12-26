'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'divisible-versus-the-rest': {
    title: 'Total minus the multiples gives the rest, then subtract again',
    hint: 'k = n / m counts the multiples: 10 / 3 = 3, namely 3, 6 and 9.',
    steps: [
      'Total 1 to 10 is 10 x 11 / 2 = 55.',
      'k = 3 multiples fit: 3, 6, 9. Their sum is 3 x (1 + 2 + 3) = 18.',
      'The rest is 55 - 18 = 37.',
      'Answer: 37 - 18 = 19.',
    ],
  },
  'keep-that-pair-sum': {
    title: 'The first pair sets the score, then pairs must keep matching it',
    hint: 'Deleting the front two is walking the array two steps at a time.',
    steps: [
      'First pair 3 + 2 = 5. The score is 5 and operations = 1.',
      'Next front pair is 1 + 4 = 5. It matches, so operations = 2.',
      'Only [5] is left — fewer than two elements, so no new pair exists.',
      'Answer: 2 operations.',
    ],
  },
  'longest-one-way-run': {
    title: 'One counter climbs, the other resets, equal neighbours reset both',
    hint: 'Strict means strict: 3 to 3 is neither up nor down, so both runs restart.',
    steps: [
      '1 to 4 goes up: the increasing run is 2 long.',
      '4 to 3 goes down: the increasing run resets and the decreasing run is 2.',
      '3 to 3 is equal: both runs restart at length 1.',
      '3 to 2 goes down again. Best run seen: 2.',
    ],
  },
  'most-frequent-winners': {
    title: 'Count everything, find the peak, then add every tie at the peak',
    hint: 'The answer adds frequencies, not the number of winning values.',
    steps: [
      'Count: 1 appears twice and 2 appears twice. 3 and 4 appear once.',
      'The peak frequency is 2.',
      'Value 1 is on the peak: add its 2. Value 2 is on the peak: add its 2.',
      'Answer: 2 + 2 = 4.',
    ],
  },
  'odd-tail-ones-first': {
    title: 'Save one 1 for the tail so the number stays odd, front the rest',
    hint: 'An odd binary number ends in 1 — that reserved bit is never spent up front.',
    steps: [
      '"0101" has two 1s and two 0s.',
      'All but one 1 go first: one front "1".',
      'Then both zeros: "100".',
      'The reserved tail 1 finishes it: "1001".',
    ],
  },
};

export default function Dec26AcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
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
            {problemSlug === 'divisible-versus-the-rest' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2"><span className={chip(step >= 0, false)}>total 55</span><span className={chip(step >= 3, step >= 1)}>divisible 18</span><span className={chip(step >= 3, step >= 2)}>rest 37</span></div>
                <p className="font-mono text-sm">{step >= 3 ? '37 - 18 = 19' : step >= 2 ? 'rest = 55 - 18 = 37' : step >= 1 ? 'multiples 3, 6, 9 sum to 18' : 'n = 10, m = 3'}</p>
              </div>
            )}
            {problemSlug === 'keep-that-pair-sum' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[3, 2, 1, 4, 5].map((v, i) => <span key={i} className={chip(step >= 1 && i <= 3, step >= 0 && i <= 1)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 2 ? '[5] remains — stop' : step >= 1 ? '1 + 4 = 5 matches the score' : step >= 0 ? '3 + 2 = 5 sets the score' : 'pairs are (3,2) then (1,4)'}</p>
              </div>
            )}
            {problemSlug === 'longest-one-way-run' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[1, 4, 3, 3, 2].map((v, i) => <span key={i} className={chip(step >= 3 && i >= 3, step >= i - 1)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'down run ends at length 2 — best is 2' : step >= 2 ? '3 to 3: equal, both runs restart' : step >= 1 ? '4 to 3: down run is 2, up resets' : step >= 0 ? '1 to 4: up run is 2' : 'track up and down runs together'}</p>
              </div>
            )}
            {problemSlug === 'most-frequent-winners' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[1, 2, 2, 3, 1, 4].map((v, i) => <span key={i} className={chip(step >= 3 && (v === 1 || v === 2), step >= 1)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'peak 2 twice: 2 + 2 = 4' : step >= 2 ? 'peak frequency is 2' : step >= 1 ? 'freq: 1x2, 2x2, 3x1, 4x1' : 'count every value first'}</p>
              </div>
            )}
            {problemSlug === 'odd-tail-ones-first' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{(step >= 1 ? ['1', '0', '0', '1'] : ['0', '1', '0', '1']).map((v, i) => <span key={i} className={chip(step >= 3 && i === 3, step >= 1)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? '"1001" — odd and largest' : step >= 2 ? 'both zeros in the middle' : step >= 1 ? 'spare 1 goes first, one 1 saved' : 's = "0101": two 1s, two 0s'}</p>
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
