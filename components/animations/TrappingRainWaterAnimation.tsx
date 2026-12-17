'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const HEIGHTS = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1];

type Step = {
  left: number;
  right: number;
  leftMax: number;
  rightMax: number;
  total: number;
  water: number[];
  info: string;
};

const Z = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const STEPS: Step[] = [
  { left: 0, right: 11, leftMax: 0, rightMax: 0, total: 0, water: Z, info: 'left=0 (0) < right=11 (1): the smaller side works. 0 becomes leftMax — a boundary bar holds no water. left -> 1.' },
  { left: 1, right: 11, leftMax: 0, rightMax: 1, total: 0, water: Z, info: 'left=1 (1) is not < right=11 (1), so work from the right: rightMax = 1. right -> 10.' },
  { left: 1, right: 10, leftMax: 1, rightMax: 1, total: 0, water: Z, info: 'left=1 (1) < right=10 (2): 1 becomes leftMax. left -> 2.' },
  { left: 2, right: 10, leftMax: 1, rightMax: 1, total: 1, water: [0,0,1,0,0,0,0,0,0,0,0,0], info: 'left=2 (0) < right=10 (2) and 0 < leftMax=1: water = 1 - 0 = 1. Total = 1. left -> 3.' },
  { left: 3, right: 10, leftMax: 1, rightMax: 2, total: 1, water: [0,0,1,0,0,0,0,0,0,0,0,0], info: 'left=3 (2) is not < right=10 (2), so work from the right: rightMax = 2. right -> 9.' },
  { left: 3, right: 9, leftMax: 1, rightMax: 2, total: 2, water: [0,0,1,0,0,0,0,0,0,1,0,0], info: 'right=9 (1) < rightMax=2: water = 2 - 1 = 1. Total = 2. right -> 8.' },
  { left: 3, right: 8, leftMax: 1, rightMax: 2, total: 2, water: [0,0,1,0,0,0,0,0,0,1,0,0], info: 'right=8 (2) is not below rightMax, so rightMax stays 2. right -> 7 (the tallest bar).' },
  { left: 3, right: 7, leftMax: 2, rightMax: 2, total: 2, water: [0,0,1,0,0,0,0,0,0,1,0,0], info: 'left=3 (2) < right=7 (3): 2 becomes leftMax. left -> 4.' },
  { left: 4, right: 7, leftMax: 2, rightMax: 2, total: 3, water: [0,0,1,0,1,0,0,0,0,1,0,0], info: 'left=4 (1) < leftMax=2: water = 2 - 1 = 1. Total = 3. left -> 5.' },
  { left: 5, right: 7, leftMax: 2, rightMax: 2, total: 5, water: [0,0,1,0,1,2,0,0,0,1,0,0], info: 'left=5 (0) < leftMax=2: water = 2 - 0 = 2. Total = 5. left -> 6.' },
  { left: 6, right: 7, leftMax: 2, rightMax: 2, total: 6, water: [0,0,1,0,1,2,1,0,0,1,0,0], info: 'left=6 (1) < leftMax=2: water = 2 - 1 = 1. Total = 6. left meets right at the tallest bar — pointers cross, stop.' },
];

type Speed = 0.5 | 1 | 2;

export default function TrappingRainWaterAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [step, setStep] = useState<Step | null>(null);
  const [showInsight, setShowInsight] = useState(false);

  useGSAP(() => {
    return () => {
      if (timelineRef.current) { timelineRef.current.kill(); timelineRef.current = null; }
    };
  }, { scope: containerRef });

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true); setInfo('Two pointers walk inward. The side with the shorter bar decides its own water level.'); setStep(null); setShowInsight(false);
    const tl = gsap.timeline({ onComplete: () => setIsPlaying(false) });
    tl.timeScale(speed); timelineRef.current = tl;
    STEPS.forEach((s, idx) => {
      tl.call(() => { setStep(s); setInfo(s.info); });
      tl.to({}, { duration: idx === STEPS.length - 1 ? 0.9 : 0.8 });
    });
    tl.call(() => setShowInsight(true));
  }, [isPlaying, speed]);

  const reset = useCallback(() => {
    if (timelineRef.current) { timelineRef.current.kill(); timelineRef.current = null; }
    setIsPlaying(false); setInfo(''); setStep(null); setShowInsight(false);
  }, []);

  const changeSpeed = useCallback((newSpeed: Speed) => {
    setSpeed(newSpeed);
    if (timelineRef.current) timelineRef.current.timeScale(newSpeed);
  }, []);

  const labelFor = (i: number): string => {
    if (!step) return '';
    if (i === step.left && i === step.right) return 'L/R';
    if (i === step.left) return 'left';
    if (i === step.right) return 'right';
    return '';
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            height = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1] — blue = trapped water
          </span>
          <div className="mt-3 flex items-end gap-1.5 overflow-x-auto pb-1">
            {HEIGHTS.map((h, i) => {
              const w = step ? step.water[i] : 0;
              const isPointer = step !== null && (i === step.left || i === step.right);
              return (
                <div key={i} className="flex flex-col items-center gap-1 shrink-0">
                  <span className="text-[10px] font-mono font-bold text-blue-700 min-h-[14px]">{w > 0 ? `+${w}` : ''}</span>
                  <div className="flex flex-col justify-end items-center w-8">
                    <div className="w-8 rounded-t-sm bg-blue-300 border border-blue-400 border-b-0 transition-all" style={{ height: `${w * 22}px` }} />
                    <div className={`w-8 rounded-t-sm border font-mono text-center text-sm font-bold transition-all ${isPointer ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.25)] text-[var(--primary)]' : 'border-[var(--hairline)] bg-amber-100 text-[var(--ink)]'}`} style={{ height: `${Math.max(h * 22, 6)}px` }} />
                  </div>
                  <span className="text-[10px] font-mono text-[var(--ink-muted-48)]">[{i}] {h}</span>
                  <span className="text-[10px] font-mono font-bold text-[var(--primary)] min-h-[14px]">{labelFor(i)}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-sm">
            <span>leftMax = <strong>{step ? step.leftMax : '-'}</strong></span>
            <span>rightMax = <strong>{step ? step.rightMax : '-'}</strong></span>
            <span>total water = <strong className="text-blue-800">{step ? step.total : '-'}</strong></span>
          </div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Why the shorter side is safe to settle.</p>
            <p className="mt-1 text-xs">
              Water on a bar is capped by the smaller of the tallest bars on its left and right. When
              height[left] &lt; height[right], everything left of the right pointer already guarantees a
              right wall of at least height[right], so the left pointer alone decides: if it is below
              leftMax, it traps leftMax - height[left]. Symmetric on the right. O(N) time, O(1) space.
            </p>
          </div>
        )}
      </div>
      <div className="gsap-controls">
        <button onClick={play} disabled={isPlaying} aria-label="Play animation">▶ Play</button>
        <button onClick={reset} aria-label="Reset animation">↺ Reset</button>
        <div className="ml-auto flex items-center gap-1">
          {([0.5, 1, 2] as Speed[]).map((s) => (
            <button key={s} onClick={() => changeSpeed(s)} className={speed === s ? 'active' : ''} aria-label={`Set speed to ${s}x`}>{s}x</button>
          ))}
        </div>
      </div>
    </div>
  );
}
