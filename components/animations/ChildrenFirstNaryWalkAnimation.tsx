'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Step { phase: number; value: number; info: string }
const STEPS: Step[] = [
  { phase: 0, value: 0, info: 'Tree: 1 has children 3, 2, 4; node 3 has children 5, 6. Postorder reports a node only after all its children.' },
  { phase: 1, value: 2, info: 'First child subtree (3): its children 5 and 6 are leaves, appended first: [5, 6].' },
  { phase: 2, value: 3, info: 'Node 3 itself is appended only after its children: [5, 6, 3].' },
  { phase: 3, value: 5, info: 'Children 2 and 4 are leaves, appended in order: [5, 6, 3, 2, 4]. Root 1 comes last: [5, 6, 3, 2, 4, 1].' }
];
type Speed = 0.5 | 1 | 2;
export default function ChildrenFirstNaryWalkAnimation({ problemSlug }: AnimationComponentProps) {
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
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Every child subtree finishes completely before its parent is reported</span>

          <div className="mt-3 flex flex-col items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold">1{phaseNow>=3?<span className="ml-2 font-mono text-[11px] font-bold text-[var(--primary)]">last</span>:null}</div>
            <div className="flex justify-center gap-8">
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold">3{phaseNow>=2?<span className="ml-2 font-mono text-[11px] font-bold text-[var(--primary)]">3rd</span>:null}</div>
                <div className="flex gap-4"><span className={`flex items-center justify-center w-10 h-10 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-sm font-bold ${phaseNow>=1?'':'opacity-40'}`}>5</span><span className={`flex items-center justify-center w-10 h-10 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-sm font-bold ${phaseNow>=1?'':'opacity-40'}`}>6</span></div>
              </div>
              <div className={`flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold ${phaseNow>=3?'':'opacity-40'}`}>2</div>
              <div className={`flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold ${phaseNow>=3?'':'opacity-40'}`}>4</div>
            </div>
          </div>
          <div className="mt-3 font-mono text-sm">result so far: <strong>{phaseNow>=3?'[5, 6, 3, 2, 4, 1]':phaseNow>=2?'[5, 6, 3]':phaseNow>=1?'[5, 6]':'[]'}</strong></div>

          <div className="mt-4 font-mono text-sm">nodes appended so far = <strong>{step ? step.value : 0}</strong> of 6 — children always before their parent</div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Append after the child loop — that is postorder.</p>
            <p className="mt-1 text-xs">With many children, one ordered loop replaces the binary left/right pair. Finishing each subtree completely before the next is what postorder promises.</p>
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
