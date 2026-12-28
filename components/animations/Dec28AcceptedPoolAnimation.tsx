'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'cyclic-shift-cipher': {
    title: 'Position i takes the letter k places ahead in the original string',
    hint: 'Modulo n wraps the read: past the last letter comes the first again.',
    steps: [
      'i = 0 reads s[3] = t. Output so far: t.',
      'i = 1 wraps to s[0] = d. Output: td.',
      'i = 2 reads s[1] = a. Output: tda.',
      'i = 3 reads s[2] = r. Answer: tdar.',
    ],
  },
  'coin-game-last-move': {
    title: '115 has one breakdown, so every turn is forced',
    hint: 'Turns = min(x, y / 4): the scarcer pile ends the game. Odd turns, Alice wins.',
    steps: [
      'Only way to make 115: 1 x 75 + 4 x 10.',
      'Turns available: min(2, 7 / 4) = min(2, 1) = 1.',
      '1 turn is odd, so Alice makes the last move.',
      'Answer: Alice.',
    ],
  },
  'tallest-triangle-you-can-build': {
    title: 'Each row is paid from its own pile, and rows alternate colors',
    hint: 'Only two first-row colors exist. Simulate both, keep the taller build.',
    steps: [
      'Start red: row 3 needs 3 red, only 1 left. Height 2.',
      'Start blue: row 1 takes 1 blue (3 left).',
      'Row 2 takes 2 red — exactly the red held.',
      'Row 3 takes 3 blue. Answer: height 3.',
    ],
  },
  'snake-through-the-matrix': {
    title: 'Track (row, col) only — the value is row x n + col',
    hint: 'No grid needs to be built: each command nudges one coordinate by one.',
    steps: [
      'Start at (0,0), value 0.',
      'RIGHT moves to (0,1).',
      'DOWN moves to (1,1).',
      'Value = 1 x 2 + 1 = 3. Answer: 3.',
    ],
  },
  'multiply-the-smallest-k-times': {
    title: 'Each round multiplies the first occurrence of the minimum',
    hint: 'Strict less-than in the scan keeps the first minimum on ties.',
    steps: [
      'Round 1: min 1 at index 1 becomes 2.',
      'Round 2: first min 2 at index 0 becomes 4.',
      'Rounds 3-4: min 2 at index 1, then min 3 at index 2.',
      'Round 5: first min 4 at index 0 becomes 8. Answer: [8,4,6,5,6].',
    ],
  },
};

export default function Dec28AcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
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
            {problemSlug === 'cyclic-shift-cipher' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{['d', 'a', 'r', 't'].map((v, i) => <span key={i} className={chip(step === 0 && i === 3 || step === 1 && i === 0 || step === 2 && i === 1 || step === 3 && i === 2, step > i)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'i = 3 reads r: answer tdar' : step >= 2 ? 'i = 2 reads a' : step >= 1 ? 'i = 1 wraps to d' : step >= 0 ? 'i = 0 reads t from s[3]' : 's = dart, k = 3: read k ahead'}</p>
              </div>
            )}
            {problemSlug === 'coin-game-last-move' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{['x = 2', 'y = 7', 'turns = 1'].map((v, i) => <span key={i} className={chip(step === i + 1 || step >= 2 && i === 2, step > i + 1)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'odd turns: Alice makes the last move' : step >= 2 ? 'turns = min(2, 7 / 4) = 1' : step >= 1 ? 'one 75 + four 10s makes 115' : step >= 0 ? 'every turn spends 1 x 75 and 4 x 10' : 'x = 2, y = 7: who makes the last move?'}</p>
              </div>
            )}
            {problemSlug === 'tallest-triangle-you-can-build' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{['1B · row 1', '2R · row 2', '3B · row 3'].map((v, i) => <span key={i} className={chip(step >= 1 && i === step - 1, step > i + 1)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'row 3 takes 3 blue: height 3' : step >= 2 ? 'row 2 takes the 2 red' : step >= 1 ? 'start blue: row 1 takes 1 blue' : step >= 0 ? 'start red stalls at row 3' : 'red = 2, blue = 4: blue-start rows'}</p>
              </div>
            )}
            {problemSlug === 'snake-through-the-matrix' && (
              <div className="space-y-3 text-center">
                <div className="mx-auto grid max-w-[180px] grid-cols-2 justify-center gap-2">{['0', '1', '2', '3'].map((v, i) => <span key={i} className={chip(step === 0 && i === 0 || step === 1 && i === 1 || step >= 2 && i === 3, step > 0 && i !== 3)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'at (1,1): value 1 x 2 + 1 = 3' : step >= 2 ? 'DOWN to (1,1)' : step >= 1 ? 'RIGHT to (0,1)' : step >= 0 ? 'start at (0,0): value 0' : 'n = 2: RIGHT, then DOWN'}</p>
              </div>
            )}
            {problemSlug === 'multiply-the-smallest-k-times' && (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap justify-center gap-2">{[2, 1, 3, 5, 6].map((v, i) => <span key={i} className={chip(step === 0 && i === 1 || step === 1 && i === 0 || step === 2 && i === 2 || step === 3 && i === 0, step === 3)}>{v}</span>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'round 5: first 4 at index 0 becomes 8' : step >= 2 ? 'rounds 3-4: indices 1 then 2 double' : step >= 1 ? 'round 2: first 2 at index 0 becomes 4' : step >= 0 ? 'round 1: min 1 at index 1 becomes 2' : '[2,1,3,5,6], k = 5, multiply by 2'}</p>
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
