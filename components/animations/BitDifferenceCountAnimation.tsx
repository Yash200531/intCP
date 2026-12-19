'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Step { phase: number; diffs: number; info: string }
const STEPS: Step[] = [
  { phase: 0, diffs: 0, info: 'x = 1 and y = 4. Write both in binary, same bit positions: 0001 and 0100. Positions line up by place value, not by text length.' },
  { phase: 1, diffs: -1, info: 'XOR the two numbers: bits that agree cancel to 0, bits that differ become 1. 0001 XOR 0100 = 0101.' },
  { phase: 2, diffs: 1, info: 'Count the 1 bits in 0101: the lowest bit is 1 — that is one differing position (1 vs 0).' },
  { phase: 3, diffs: 2, info: 'The next bit is also 1 (0 vs 1) — a second difference. No more 1 bits: Hamming distance = 2. Return 2.' },
];
type Speed = 0.5 | 1 | 2;
export default function BitDifferenceCountAnimation({ problemSlug }: AnimationComponentProps) {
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
  const row = (bits: number[], label: string, highlight: boolean) => (
    <div className="flex gap-2 items-center">
      <span className="font-mono text-xs w-16">{label}</span>
      {bits.map((b, i) => {
        const diff = highlight && b !== [0, 1, 0, 1][i] ? false : highlight && [0, 1, 0, 1][i] === 1;
        return <div key={i} className={`flex items-center justify-center w-10 h-10 rounded-md border font-mono text-sm font-bold transition-all ${diff ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]' : 'border-[var(--hairline)] bg-canvas-parchment'}`}>{b}</div>;
      })}
    </div>
  );
  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">x = 1, y = 4 — XOR marks the differences, then count the 1s</span>
          <div className="mt-3 flex flex-col gap-2">
            {row([0, 0, 0, 1], 'x = 0001', !!step && step.phase >= 2)}
            {row([0, 1, 0, 0], 'y = 0100', !!step && step.phase >= 2)}
            {row([0, 1, 0, 1], 'x^y = 0101', !!step && step.phase >= 1)}
          </div>
          <div className="mt-3 font-mono text-sm">differing bits = <strong>{step && step.diffs >= 0 ? step.diffs : '-'}</strong></div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">XOR is the difference detector.</p>
            <p className="mt-1 text-xs">x ^ y has a 1 exactly where x and y differ, so the answer is the popcount of x ^ y — Integer.bitCount in Java, __builtin_popcount in C++.</p>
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
