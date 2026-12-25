'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'three-sides-one-triangle': {
    title: 'Check the three pair sums before naming the triangle',
    hint: 'Equality is not enough: 1 + 2 = 3 lies flat and never closes.',
    steps: [
      'Sides 3, 3, 3: every pair sums to 6, which beats 3. The triangle closes.',
      'All three sides are equal, so the type is equilateral.',
      'Now try 3, 4, 5: 7 > 5, 8 > 4 and 9 > 3. It closes too.',
      'No pair of 3, 4, 5 is equal, so the type is scalene.',
    ],
  },
  'double-and-missing-number': {
    title: 'Mark every value seen, then read off the two exceptions',
    hint: 'The repeated value is seen twice; the missing value is never seen.',
    steps: [
      'Mark 1 and 3 as seen. Nothing repeats yet.',
      'Mark 2 in the bottom-left cell. Still no repeat.',
      'The bottom-right 2 is already marked: 2 is the repeated value.',
      'Scanning 1..4, only 4 was never marked. Answer: [2, 4].',
    ],
  },
  'words-holding-the-letter': {
    title: 'Search each word once and record its index on a hit',
    hint: 'The answer holds indices, not the matching words.',
    steps: [
      'x = "a". Search "abc": the letter is there. Record index 0.',
      'Search "bcd": no "a" inside. Index 1 is skipped.',
      'Search "aaaa": the first "a" hits at once. Classify index 2 once.',
      'Search "cbc": no "a". Answer: [0, 2].',
    ],
  },
  'keyboard-that-reverses': {
    title: 'Replay the keystrokes: i flips the screen instead of typing',
    hint: 'i is a command, not a letter — it never appears on screen.',
    steps: [
      'Type s, t, r normally. The screen reads "str".',
      'The next keystroke is i, so the screen flips over.',
      'After the flip the screen reads "rts" — and no i was typed.',
      'Type n, then g after the reversed text: "rtsng".',
    ],
  },
  'four-buttons-how-many-lights': {
    title: 'One press, four buttons, four different light patterns',
    hint: 'Only button parity matters: pressing twice cancels out.',
    steps: [
      'Button 1 flips every bulb: off off off.',
      'Button 2 flips only the even bulb 2: on off on.',
      'Button 3 flips the odd bulbs 1 and 3: off on off.',
      'Button 4 flips bulb 1 of the first three: off on on. That is 4 patterns.',
    ],
  },
};

export default function Dec25AcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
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
            {problemSlug === 'three-sides-one-triangle' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{(step >= 2 ? [3, 4, 5] : [3, 3, 3]).map((side, i) => <span key={i} className={chip(step >= 3, step >= 1)}>{side}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? '3+4 > 5 · 3+5 > 4 · 4+5 > 3 — scalene' : step >= 2 ? 'now 3, 4, 5: check every pair sum' : step >= 1 ? '3+3 > 3 three times — equilateral' : 'pair sums must beat the third side'}</p>
              </div>
            )}
            {problemSlug === 'double-and-missing-number' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[[1, 3], [2, 2]].flatMap((row, r) => row.map((v, c) => <span key={`${r}-${c}`} className={chip(step >= 3 && v === 2, step >= 1 && !(r === 1 && c === 1))}>{v}</span>))}<span className={chip(step >= 3, false)}>4 = missing</span></div>
                <p className="font-mono text-sm">{step >= 3 ? 'answer [2, 4]: repeated first, missing second' : step >= 2 ? 'the second 2 was already marked' : 'mark each grid value as seen'}</p>
              </div>
            )}
            {problemSlug === 'words-holding-the-letter' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{['abc', 'bcd', 'aaaa', 'cbc'].map((w, i) => <span key={w} className={chip(step >= 2 && (i === 0 || i === 2), step >= i)}>{w} ({i})</span>)}</div>
                <p className="font-mono text-sm">x = a · indices: {step >= 3 ? '[0, 2]' : step >= 2 ? '0, 2 so far' : step >= 0 ? '0 so far' : '—'}</p>
              </div>
            )}
            {problemSlug === 'keyboard-that-reverses' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{['s', 't', 'r', 'i', 'n', 'g'].map((k) => <span key={k} className={chip(step >= 2 && k === 'i', step >= 1)}>{k}</span>)}</div>
                <p className="font-mono text-sm">screen: {step >= 3 ? '"rtsng"' : step >= 2 ? '"rts" (flipped)' : step >= 0 ? '"str"' : '—'}</p>
              </div>
            )}
            {problemSlug === 'four-buttons-how-many-lights' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[1, 2, 3, 4].map((b) => <span key={b} className={chip(step >= 3, step >= b - 1)}>button {b}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? '4 different patterns' : step >= 2 ? 'off off off · on off on · off on off' : step >= 1 ? 'off off off · on off on' : step >= 0 ? 'off off off' : 'n = 3, presses = 1'}</p>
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
