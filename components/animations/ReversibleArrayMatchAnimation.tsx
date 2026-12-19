'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
const TARGET = [1, 2, 3, 4];
const ARR = [2, 4, 1, 3];
interface Step { spentIdx: number; counts: Record<number, number>; info: string }
const STEPS: Step[] = [
  { spentIdx: -1, counts: { 1: 1, 2: 1, 3: 1, 4: 1 }, info: 'Count target: 1, 2, 3, 4 each once. Reversals reorder arr but never create or remove values — only the multiset matters.' },
  { spentIdx: 0, counts: { 1: 1, 2: 0, 3: 1, 4: 1 }, info: 'Spend arr[0]=2: 2 goes 1 -> 0.' },
  { spentIdx: 1, counts: { 1: 1, 2: 0, 3: 1, 4: 0 }, info: 'Spend arr[1]=4: 4 goes 1 -> 0.' },
  { spentIdx: 2, counts: { 1: 0, 2: 0, 3: 1, 4: 0 }, info: 'Spend arr[2]=1: 1 goes 1 -> 0.' },
  { spentIdx: 3, counts: { 1: 0, 2: 0, 3: 0, 4: 0 }, info: 'Spend arr[3]=3: 3 goes 1 -> 0. Same multiset — reversals can build target. Return true.' },
];
type Speed = 0.5 | 1 | 2;
export default function ReversibleArrayMatchAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [step, setStep] = useState<Step | null>(null);
  const [showInsight, setShowInsight] = useState(false);
  useGSAP(() => { return () => { if (timelineRef.current) { timelineRef.current.kill(); timelineRef.current = null; } }; }, { scope: containerRef });
  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true); setStep(STEPS[0]); setShowInsight(false);
    const tl = gsap.timeline({ onComplete: () => setIsPlaying(false) });
    tl.timeScale(speed); timelineRef.current = tl;
    STEPS.forEach((s, idx) => { tl.call(() => setStep(s)); tl.to({}, { duration: idx === STEPS.length - 1 ? 0.9 : 0.85 }); });
    tl.call(() => setShowInsight(true));
  }, [isPlaying, speed]);
  const reset = useCallback(() => { if (timelineRef.current) { timelineRef.current.kill(); timelineRef.current = null; } setIsPlaying(false); setStep(null); setShowInsight(false); }, []);
  const changeSpeed = useCallback((ns: Speed) => { setSpeed(ns); if (timelineRef.current) timelineRef.current.timeScale(ns); }, []);
  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">target = [1,2,3,4] · arr = [2,4,1,3] — count target, spend arr</span>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-medium mb-2">arr (spending)</div>
              <div className="flex gap-2">
                {ARR.map((v, i) => {
                  const spent = step !== null && i <= step.spentIdx;
                  return <div key={i} className={`flex items-center justify-center w-10 h-10 rounded-md border font-mono text-sm font-bold transition-all ${spent ? 'border-green-500 bg-green-100 text-green-900' : 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink)]'}`}>{v}</div>;
                })}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium mb-2">remaining counts</div>
              <div className="flex gap-2">
                {TARGET.map((v) => (
                  <div key={v} className="flex flex-col items-center">
                    <div className={`flex items-center justify-center w-10 h-10 rounded-md border font-mono text-sm font-bold ${step && step.counts[v] === 0 ? 'border-green-500 bg-green-100 text-green-900' : 'border-[var(--hairline)] bg-canvas-parchment'}`}>{v}</div>
                    <span className="font-mono text-xs mt-1">x{step ? step.counts[v] : '-'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Ignore positions, compare multisets.</p>
            <p className="mt-1 text-xs">If a spend ever hits a 0 counter (or a missing key), arr has a value target does not — return false at once. Sorting also works; counting is O(n) with a hash map.</p>
          </div>
        )}
      </div>
      <div className="gsap-controls">
        <button onClick={play} disabled={isPlaying} aria-label="Play animation">▶ Play</button>
        <button onClick={reset} aria-label="Reset animation">↺ Reset</button>
        <div className="ml-auto flex items-center gap-1">
          {([0.5, 1, 2] as Speed[]).map((s) => (<button key={s} onClick={() => changeSpeed(s)} className={speed === s ? 'active' : ''} aria-label={`Set speed to ${s}x`}>{s}x</button>))}
        </div>
      </div>
    </div>
  );
}
