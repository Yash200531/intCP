'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Step { phase: number; value: number; info: string }
const STEPS: Step[] = [
  { phase: 0, value: 0, info: 'Tree [3, 9, 20, null, null, 15, 7]. A left leaf needs two things: it is a leaf, and it is a left child.' },
  { phase: 1, value: 9, info: 'Root 3: left child 9 is a leaf, so it counts. Running total 9.' },
  { phase: 2, value: 24, info: 'Node 20: left child 15 is a leaf, so it counts too. Total 9 + 15 = 24. Right leaf 7 never counts.' },
  { phase: 3, value: 24, info: 'Nothing else is a left leaf. Answer 24 — the right subtree was still searched, just never its right leaves.' }
];
type Speed = 0.5 | 1 | 2;
export default function LeftLeafSumTallyAnimation({ problemSlug }: AnimationComponentProps) {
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
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Leaf AND left child — both conditions, every node</span>

          <div className="mt-3 flex flex-col items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold">3</div>
            <div className="flex justify-center gap-16">
              <div className={`flex items-center justify-center w-12 h-12 rounded-full border font-mono text-base font-bold ${phaseNow>=1?'border-green-600 bg-green-100 text-green-800':'border-[var(--primary)] bg-[rgba(194,65,12,0.10)]'}`}>9{phaseNow>=1?<span className="ml-1 font-mono text-[11px] font-bold">+9</span>:null}</div>
              <div className="flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold">20</div>
            </div>
            <div className="flex justify-center gap-10">
              <div className="w-12 h-12" /><div className="w-12 h-12" />
              <div className={`flex items-center justify-center w-12 h-12 rounded-full border font-mono text-base font-bold ${phaseNow>=2?'border-green-600 bg-green-100 text-green-800':'border-[var(--primary)] bg-[rgba(194,65,12,0.10)]'}`}>15{phaseNow>=2?<span className="ml-1 font-mono text-[11px] font-bold">+15</span>:null}</div>
              <div className={`flex items-center justify-center w-12 h-12 rounded-full border border-[var(--hairline)] font-mono text-base font-bold text-[var(--ink-muted-80)] ${phaseNow>=2?'line-through opacity-50':''}`}>7</div>
            </div>
          </div>
          <div className="mt-3 font-mono text-sm">7 is a leaf but a right child — crossed out, never counted</div>

          <div className="mt-4 font-mono text-sm">left-leaf sum so far = <strong>{step ? step.value : 0}</strong> — 9 + 15 = 24</div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">The left child gets a leaf test; the right side is only searched.</p>
            <p className="mt-1 text-xs">A right leaf is still a leaf, but it is not a left leaf. Testing the left child for leaf-ness at each node, and recursing everywhere, counts exactly the left leaves.</p>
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
