'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
const PATH = [5, 4, 11, 2];
interface Step { upto: number; sum: number; info: string }
const STEPS: Step[] = [
  { upto: -1, sum: 0, info: 'targetSum = 22. A valid path must start at the root (5) and end at a leaf. Carry the remaining sum down: 22 - 5 = 17 still needed below the root.' },
  { upto: 0, sum: 5, info: 'At root 5: running sum = 5. Not a leaf, so reaching the target here would not count — keep descending.' },
  { upto: 1, sum: 9, info: 'Go left to 4: running sum = 5 + 4 = 9. (The code passes 17 - 4 = 13 down from here.)' },
  { upto: 2, sum: 20, info: 'Go left to 11: running sum = 9 + 11 = 20. Still one step short — 11 is not a leaf.' },
  { upto: 3, sum: 22, info: 'Go to 2: sum = 20 + 2 = 22, and 2 is a leaf. Root-to-leaf path 5 -> 4 -> 11 -> 2 hits the target. Return true.' },
];
type Speed = 0.5 | 1 | 2;
export default function RootToLeafSumCheckAnimation({ problemSlug }: AnimationComponentProps) {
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
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">targetSum = 22 — follow 5 -&gt; 4 -&gt; 11 -&gt; 2, a root-to-leaf path</span>
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            {PATH.map((v, i) => {
              const on = step !== null && i <= step.upto;
              const leaf = i === PATH.length - 1;
              return (
                <div key={i} className="flex items-center gap-2">
                  <div className={`flex items-center justify-center w-11 h-11 rounded-full border font-mono text-sm font-bold transition-all ${on ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]' : 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink-muted-80)]'}`}>{v}</div>
                  {leaf && on ? <span className="text-xs font-bold text-green-800">leaf</span> : null}
                  {i < PATH.length - 1 ? <span className="font-mono text-[var(--ink-muted-80)]">-&gt;</span> : null}
                </div>
              );
            })}
          </div>
          <div className="mt-3 font-mono text-sm">running sum = <strong>{step ? step.sum : '-'}</strong><span className="text-[var(--ink-muted-80)] text-xs ml-3">target 22</span></div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Only leaves can finish the path.</p>
            <p className="mt-1 text-xs">Pass targetSum - node.val downward. At a leaf, the path works exactly when what remains equals the leaf value. Empty tree returns false, even for target 0.</p>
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
