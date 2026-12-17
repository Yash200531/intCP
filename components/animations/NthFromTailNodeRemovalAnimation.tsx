'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const NODES = [1, 2, 3, 4, 5];
const N = 2;

// Indices: -1 is the dummy node, 0..4 are NODES.
type Step = {
  fast: number;
  slow: number;
  removed: number | null;
  info: string;
};

const STEPS: Step[] = [
  {
    fast: -1,
    slow: -1,
    removed: null,
    info: 'fast = slow = dummy, and n = 2. fast will take a 2-node head start, so the gap between fast and slow stays exactly 2.',
  },
  {
    fast: 0,
    slow: -1,
    removed: null,
    info: 'Head-start step 1 of 2: fast moves dummy -> 1.',
  },
  {
    fast: 1,
    slow: -1,
    removed: null,
    info: 'Head-start step 2 of 2: fast moves 1 -> 2. fast is now exactly n = 2 nodes ahead of slow.',
  },
  {
    fast: 2,
    slow: 0,
    removed: null,
    info: 'Move both together while fast.next exists: fast -> 3, slow -> 1. The 2-node gap never changes.',
  },
  {
    fast: 3,
    slow: 1,
    removed: null,
    info: 'Move both together again: fast -> 4, slow -> 2.',
  },
  {
    fast: 4,
    slow: 2,
    removed: null,
    info: 'Move both together again: fast -> 5, slow -> 3. Now fast.next is null, so stop. slow.next is node 4 — the 2nd node from the end.',
  },
  {
    fast: 4,
    slow: 2,
    removed: 3,
    info: 'slow.next = slow.next.next links node 3 directly to node 5, bypassing node 4. Node 4 is unlinked.',
  },
  {
    fast: 4,
    slow: 2,
    removed: 3,
    info: 'Return dummy.next. Final list: 1 -> 2 -> 3 -> 5. One pass, O(1) extra space.',
  },
];

type Speed = 0.5 | 1 | 2;

export default function NthFromTailNodeRemovalAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [step, setStep] = useState<Step | null>(null);
  const [showInsight, setShowInsight] = useState(false);

  useGSAP(
    () => {
      return () => {
        if (timelineRef.current) {
          timelineRef.current.kill();
          timelineRef.current = null;
        }
      };
    },
    { scope: containerRef }
  );

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true);
    setInfo('');
    setStep(null);
    setShowInsight(false);
    const tl = gsap.timeline({ onComplete: () => setIsPlaying(false) });
    tl.timeScale(speed);
    timelineRef.current = tl;
    STEPS.forEach((s, idx) => {
      tl.call(() => {
        setStep(s);
        setInfo(s.info);
      });
      tl.to({}, { duration: idx === STEPS.length - 1 ? 0.9 : 0.85 });
    });
    tl.call(() => setShowInsight(true));
  }, [isPlaying, speed]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setStep(null);
    setShowInsight(false);
  }, []);

  const changeSpeed = useCallback((newSpeed: Speed) => {
    setSpeed(newSpeed);
    if (timelineRef.current) timelineRef.current.timeScale(newSpeed);
  }, []);

  const labelFor = (idx: number): string => {
    if (!step) return '';
    const labels: string[] = [];
    if (step.slow === idx) labels.push('slow');
    if (step.fast === idx) labels.push('fast');
    return labels.join(' / ');
  };

  const boxClass = (idx: number): string => {
    const base =
      'flex items-center justify-center w-12 h-12 rounded-md border font-mono text-sm font-bold transition-all';
    if (step && step.removed === idx)
      return `${base} border-red-400 bg-red-50 text-red-400 line-through opacity-50`;
    if (step && (step.fast === idx || step.slow === idx))
      return `${base} border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]`;
    return `${base} border-[var(--hairline)] bg-canvas-parchment text-[var(--ink)]`;
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            head = [1, 2, 3, 4, 5], n = {N} (remove the 2nd node from the end)
          </span>
          <div className="mt-3 flex flex-wrap items-start gap-1">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`flex items-center justify-center w-12 h-12 rounded-md border border-dashed font-mono text-xs font-bold transition-all ${
                  step && step.slow === -1
                    ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]'
                    : 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink-muted-80)]'
                }`}
              >
                dummy
              </div>
              <span className="text-[10px] font-mono font-bold text-[var(--primary)] min-h-[14px]">
                {labelFor(-1)}
              </span>
            </div>
            {NODES.map((v, i) => (
              <div key={i} className="flex items-start">
                <span className="font-mono text-lg text-[var(--ink-muted-48)] select-none leading-[48px]">
                  {step && step.removed === i && i === 3 ? '⤳' : '→'}
                </span>
                <div className="flex flex-col items-center gap-1">
                  <div className={boxClass(i)}>{v}</div>
                  <span className="text-[10px] font-mono font-bold text-[var(--primary)] min-h-[14px]">
                    {labelFor(i)}
                    {step && step.removed === i ? ' removed' : ''}
                  </span>
                </div>
              </div>
            ))}
            <span className="font-mono text-lg text-[var(--ink-muted-48)] leading-[48px]">→ null</span>
          </div>
        </div>

        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Keep the gap at n, then cut after slow.</p>
            <p className="mt-1 text-xs">
              fast gets an n-step head start. Moving both pointers together preserves that gap, so
              when fast reaches the last node, slow sits just before the node to remove. The dummy
              makes removing the head (n = length) the same code path. O(N) time, O(1) space.
            </p>
          </div>
        )}
      </div>

      <div className="gsap-controls">
        <button onClick={play} disabled={isPlaying} aria-label="Play animation">▶ Play</button>
        <button onClick={reset} aria-label="Reset animation">↺ Reset</button>
        <div className="ml-auto flex items-center gap-1">
          {([0.5, 1, 2] as Speed[]).map((s) => (
            <button key={s} onClick={() => changeSpeed(s)} className={speed === s ? 'active' : ''} aria-label={`Set speed to ${s}x`}>
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
