'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Step { phase: number; value: number; info: string }
const STEPS: Step[] = [
  { phase: 0, value: 0, info: 'Tree [3, 9, 20, null, null, 15, 7]. The answer is the shortest root-to-leaf path in nodes — a null child is not a leaf.' },
  { phase: 1, value: 1, info: 'Leaves return 1: node 9 has no children, so minDepth(9) = 1. The same will hold for 15 and 7.' },
  { phase: 2, value: 2, info: 'Node 20 has two leaf children returning 1 and 1, so it returns 1 + min(1, 1) = 2.' },
  { phase: 3, value: 2, info: 'Root 3: left depth 1 (node 9), right depth 2 (node 20). Answer = 1 + min(1, 2) = 2. The shortcut through 9 wins.' }
];
type Speed = 0.5 | 1 | 2;
export default function ShortestRootToLeafAnimation({ problemSlug }: AnimationComponentProps) {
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
  const phaseNow = step ? step.phase : -1;

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">The nearest leaf wins — but a missing child never counts as one</span>

          <div className="mt-3 flex flex-col items-center gap-4">
            <div className="relative flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold">3<span className={`absolute -bottom-2 -right-2 flex items-center justify-center min-w-6 h-6 px-1 rounded-full border font-mono text-[11px] font-bold ${phaseNow>=3?'border-[var(--primary)] bg-[var(--primary)] text-white':'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink-muted-80)]'}`}>d{phaseNow>=3?2:'?'}</span></div>
            <div className="flex justify-center gap-16">
              <div className="relative flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold">9<span className={`absolute -bottom-2 -right-2 flex items-center justify-center min-w-6 h-6 px-1 rounded-full border font-mono text-[11px] font-bold ${phaseNow>=1?'border-[var(--primary)] bg-[var(--primary)] text-white':'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink-muted-80)]'}`}>d{phaseNow>=1?1:'?'}</span></div>
              <div className="relative flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold">20<span className={`absolute -bottom-2 -right-2 flex items-center justify-center min-w-6 h-6 px-1 rounded-full border font-mono text-[11px] font-bold ${phaseNow>=2?'border-[var(--primary)] bg-[var(--primary)] text-white':'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink-muted-80)]'}`}>d{phaseNow>=2?2:'?'}</span></div>
            </div>
            <div className="flex justify-center gap-10">
              <div className="w-12 h-12" /><div className="w-12 h-12" />
              <div className={`relative flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold ${phaseNow>=1?'opacity-100':'opacity-40'}`}>15</div>
              <div className={`relative flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold ${phaseNow>=1?'opacity-100':'opacity-40'}`}>7</div>
            </div>
          </div>
          <div className="mt-3 font-mono text-sm">shortest path 3 {'->'} 9 has <strong>2</strong> nodes — the missing-child cases keep null from looking like a shortcut</div>

          <div className="mt-4 font-mono text-sm">minimum depth so far = <strong>{step ? step.value : 0}</strong> — answer is 2 once the root combines left 1 and right 2</div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">A null side forces the long way round.</p>
            <p className="mt-1 text-xs">When one child is missing, minDepth follows the child that exists. Only a node with two children may take the smaller side — otherwise a skewed tree would wrongly answer 1.</p>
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
