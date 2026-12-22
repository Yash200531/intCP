'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

type Speed = 0.5 | 1 | 2;

const MATRIX = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
const OPERATIONS = ['--X', 'X++', 'X++'];
const SHUFFLED = ['is2', 'sentence4', 'This1', 'a3'];
const SENTENCES = [
  { text: 'alice and bob love leetcode', count: 5 },
  { text: 'i think so too', count: 4 },
  { text: 'this is great thanks very much', count: 6 },
];

const INFO: Record<string, { title: string; hint: string; steps: string[] }> = {
  'crossed-diagonal-total': {
    title: 'Two diagonals, one pass through each row',
    hint: 'Primary: [r][r]  ·  Secondary: [r][n − 1 − r]',
    steps: ['Start with an empty total.', 'Row 0 adds 1 and 3.', 'The middle cell 5 is shared, so add it once.', 'Row 2 adds 9 and 7. Total: 25.'],
  },
  'increment-decrement-ledger': {
    title: 'Read the sign; update the running value',
    hint: 'Every valid operation has its sign at index 1.',
    steps: ['X begins at 0.', '--X subtracts one: X = -1.', 'X++ adds one: X = 0.', 'The last X++ adds one: X = 1.'],
  },
  'position-code-sentence': {
    title: 'Each ending digit points to a word slot',
    hint: 'Remove the digit, place the word, then read the slots in order.',
    steps: ['is2 fills slot 2.', 'sentence4 fills slot 4.', 'This1 fills slot 1.', 'a3 fills slot 3: “This is a sentence”.'],
  },
  'longest-sentence-count': {
    title: 'Spaces mark boundaries between words',
    hint: 'With guaranteed single spaces: word count = spaces + 1.',
    steps: ['Count the first sentence: 4 spaces + 1 = 5.', 'The second has 3 spaces + 1 = 4.', 'The third has 5 spaces + 1 = 6.', 'Keep the largest count: 6 words.'],
  },
  'keep-common-letters': {
    title: 'Remove the smallest frequency groups first',
    hint: 'If a letter goes, all of its copies go with it.',
    steps: ['“yyyzz” has two distinct letters; k = 1.', 'Count: y → 3, z → 2.', 'Sort the group sizes: 2, 3. Remove the cheaper group.', 'Delete both z characters; keep “yyy”. Minimum: 2.'],
  },
};

export default function DailyAcceptedPoolAnimation({ problemSlug }: AnimationComponentProps) {
  const config = INFO[problemSlug];
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [showInsight, setShowInsight] = useState(false);

  useEffect(() => () => { timelineRef.current?.kill(); }, []);

  const reset = useCallback(() => {
    timelineRef.current?.kill();
    timelineRef.current = null;
    setStep(-1);
    setPlaying(false);
    setShowInsight(false);
  }, []);

  const play = useCallback(() => {
    if (!config || playing) return;
    timelineRef.current?.kill();
    setPlaying(true);
    setStep(-1);
    setShowInsight(false);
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

  if (!config) return null;
  const valueAfter = (count: number) => OPERATIONS.slice(0, count).reduce((value, op) => value + (op[1] === '+' ? 1 : -1), 0);
  const processedRows = Math.max(0, step);
    const loadedSlots: string[] = [];
  SHUFFLED.slice(0, Math.max(0, step)).forEach((token) => {
    const position = Number(token.slice(-1)) - 1;
    loadedSlots[position] = token.slice(0, -1);
  });
  const counted = Math.max(0, Math.min(SENTENCES.length, step + 1));
  const bestWords = Math.max(0, ...SENTENCES.slice(0, counted).map((sentence) => sentence.count));

  return (
    <div className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">{config.title}</span>
          <div className="mt-3 rounded-lg border border-[var(--hairline)] bg-canvas-parchment p-4">
            {problemSlug === 'crossed-diagonal-total' && (
              <div className="mx-auto grid w-fit grid-cols-3 gap-2">
                {MATRIX.flatMap((row, r) => row.map((value, c) => {
                  const diagonal = r === c || c === 2 - r;
                  const visited = diagonal && r < processedRows;
                  return <div key={`${r}-${c}`} className={`flex h-12 w-12 items-center justify-center rounded border font-mono font-bold transition-colors ${visited ? 'border-green-500 bg-green-100 text-green-900' : diagonal ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-[var(--hairline)] bg-canvas text-[var(--ink)]'}`}>{value}</div>;
                }))}
              </div>
            )}
            {problemSlug === 'increment-decrement-ledger' && (
              <div className="flex flex-wrap justify-center gap-3">
                {OPERATIONS.map((op, index) => <div key={index} className={`rounded-lg border px-4 py-3 font-mono text-lg font-bold transition-colors ${step === index ? 'border-primary bg-primary/10 text-primary' : index < step ? 'border-green-500 bg-green-50 text-green-800' : 'border-[var(--hairline)] bg-canvas text-[var(--ink)]'}`}>{op}</div>)}
                <div className="basis-full text-center font-mono text-xl">X = <strong>{step < 0 ? 0 : valueAfter(step + 1)}</strong></div>
              </div>
            )}
            {problemSlug === 'position-code-sentence' && (
              <div className="space-y-4 text-center">
                <div className="flex flex-wrap justify-center gap-2">{SHUFFLED.map((token) => <span key={token} className={`rounded border px-3 py-2 font-mono text-sm ${loadedSlots[Number(token.slice(-1)) - 1] ? 'border-green-500 bg-green-50 text-green-800' : 'border-[var(--hairline)] bg-canvas text-[var(--ink)]'}`}>{token}</span>)}</div>
                <div className="flex flex-wrap justify-center gap-2">{loadedSlots.map((word, index) => <span key={index} className="rounded border border-primary/50 bg-primary/10 px-3 py-2 font-mono text-sm text-primary">{index + 1}: {word || '·'}</span>)}</div>
              </div>
            )}
            {problemSlug === 'longest-sentence-count' && (
              <div className="space-y-2">{SENTENCES.map((sentence, index) => {
                const scanned = index < counted;
                const isMax = scanned && sentence.count === bestWords;
                return <div key={sentence.text} className={`flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2 text-sm ${isMax ? 'border-green-500 bg-green-50 text-green-900' : 'border-[var(--hairline)] bg-canvas text-[var(--ink)]'}`}><span>{sentence.text}</span><span className="font-mono">{scanned ? `${sentence.count} words` : '—'}</span></div>;
              })}<p className="text-center font-mono text-sm">maximum = <strong>{bestWords || '—'}</strong></p></div>
            )}
            {problemSlug === 'keep-common-letters' && (
              <div className="space-y-4 text-center">
                <p className="font-mono text-lg">s = “yyyzz” · k = 1</p>
                <div className="flex justify-center gap-3">{[{ letter: 'y', count: 3 }, { letter: 'z', count: 2 }].map(({ letter, count }) => <div key={letter} className={`rounded border px-5 py-3 font-mono transition-colors ${step >= 3 && letter === 'z' ? 'border-red-400 bg-red-50 text-red-800 line-through' : step >= 1 && step < 3 ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-[var(--hairline)] bg-canvas text-[var(--ink)]'}`}>{letter}: {count}</div>)}</div>
                <p className="font-mono text-sm">{step >= 3 ? 'kept = “yyy” · deletions = 2' : step >= 2 ? 'sorted group sizes: 2, 3' : step >= 1 ? 'frequencies: y → 3, z → 2' : 'count each distinct letter'}</p>
              </div>
            )}
          </div>
          <p className="mt-2 font-mono text-xs text-[var(--ink-muted-80)]">{config.hint}</p>
        </div>
        <p aria-live="polite" className="min-h-[36px] font-mono text-xs text-[var(--ink-muted-80)]">{step >= 0 ? config.steps[step] : 'Press Play to trace the example.'}</p>
        {showInsight && <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800"><strong>One small rule drives the solution.</strong><p className="mt-1 text-xs">Follow the current state once, keep only the information that affects the answer, and update the result as each input is processed.</p></div>}
      </div>
      <div className="gsap-controls">
        <button onClick={play} disabled={playing} aria-label="Play animation">▶ Play</button>
        <button onClick={reset} aria-label="Reset animation">↺ Reset</button>
        <div className="ml-auto flex items-center gap-1">{([0.5, 1, 2] as Speed[]).map((rate) => <button key={rate} onClick={() => changeSpeed(rate)} className={speed === rate ? 'active' : ''} aria-label={`Set speed to ${rate}x`}>{rate}x</button>)}</div>
      </div>
    </div>
  );
}
