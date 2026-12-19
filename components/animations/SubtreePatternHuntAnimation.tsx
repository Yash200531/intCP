'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
const ROOT = [3, 4, 5, 1, 2];
const SUB = [4, 1, 2];
interface Step { phase: number; info: string }
const STEPS: Step[] = [
  { phase: 0, info: 'root = [3,4,5,1,2], subRoot = [4,1,2]. Try every node of root as the possible top of the pattern: first the root, value 3.' },
  { phase: 1, info: 'Compare at node 3: 3 != 4 (pattern top). No match here — move the search to the next node.' },
  { phase: 2, info: 'Try node 4: values match (4 = 4). Now both left children must match: 1 = 1.' },
  { phase: 3, info: 'Right children: 2 = 2. Both are leaves in the pattern, and in root the node 2 has no children either, so the shapes match. Return true.' },
  { phase: 3, info: 'Trap check (Example 2): if that node 2 had a child 0, this would fail — a subtree match must be exact, nulls included. Value-only matching is not enough.' },
];
type Speed = 0.5 | 1 | 2;
export default function SubtreePatternHuntAnimation({ problemSlug }: AnimationComponentProps) {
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
  const rootCls = (i: number, v: number) => {
    if (!step) return 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink)]';
    if (step.phase === 1 && i === 0) return 'border-red-400 bg-red-50 text-red-800';
    if (step.phase >= 2 && v === 4) return 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]';
    if (step.phase >= 2 && (v === 1 || v === 2)) return 'border-green-500 bg-green-100 text-green-900';
    return 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink)]';
  };
  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">hunt for [4,1,2] inside root [3,4,5,1,2]</span>
          <div className="mt-3 flex flex-col gap-3">
            <div className="flex gap-2 items-center"><span className="font-mono text-xs w-16">root</span>{ROOT.map((v, i) => (<div key={i} className={`flex items-center justify-center w-10 h-10 rounded-md border font-mono text-sm font-bold transition-all ${rootCls(i, v)}`}>{v}</div>))}</div>
            <div className="flex gap-2 items-center"><span className="font-mono text-xs w-16">pattern</span>{SUB.map((v, i) => (<div key={i} className={`flex items-center justify-center w-10 h-10 rounded-md border font-mono text-sm font-bold ${step && step.phase >= 2 ? 'border-green-500 bg-green-100 text-green-900' : 'border-blue-400 bg-blue-50 text-blue-900'}`}>{v}</div>))}</div>
          </div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Two questions nested: where, then exact match?</p>
            <p className="mt-1 text-xs">isSubtree tries isSameTree at each node of root. isSameTree requires equal values and equal null structure all the way down — that is what separates a subtree from a mere substructure.</p>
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
