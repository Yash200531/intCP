'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Step { phase: number; value: number; info: string }
const STEPS: Step[] = [
  { phase: 0, value: 0, info: 'Tree [1, null, 2, 3]. Preorder means root first: visit 1 before touching anything else.' },
  { phase: 1, value: 1, info: 'Left of 1 is null, so move to the right subtree rooted at 2. Append 2 next: result [1, 2].' },
  { phase: 2, value: 3, info: 'Node 2 has no left child. Its right child is 3, a leaf: append 3. Result [1, 2, 3].' },
  { phase: 3, value: 3, info: 'All nodes visited. The append happened before recursing either side, which is exactly preorder: [1, 2, 3].' }
];
type Speed = 0.5 | 1 | 2;
export default function RootFirstTreeWalkAnimation({ problemSlug }: AnimationComponentProps) {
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
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Append the root, then walk left, then right — at every node</span>

          <div className="mt-3 flex flex-col items-center gap-4">
            <div className={`relative flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold ${phaseNow>=0&&step?'ring-2 ring-[var(--primary)]':''}`}>1{phaseNow>=0&&step?<span className="absolute -bottom-2 -right-2 flex items-center justify-center min-w-6 h-6 px-1 rounded-full border border-[var(--primary)] bg-[var(--primary)] text-white font-mono text-[11px] font-bold">1st</span>:null}</div>
            <div className="flex justify-center gap-16">
              <div className="flex items-center justify-center w-12 h-12 font-mono text-xs text-[var(--ink-muted-80)]">null</div>
              <div className="relative flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold">2{phaseNow>=1?<span className="absolute -bottom-2 -right-2 flex items-center justify-center min-w-6 h-6 px-1 rounded-full border border-[var(--primary)] bg-[var(--primary)] text-white font-mono text-[11px] font-bold">2nd</span>:null}</div>
            </div>
            <div className="flex justify-center gap-10">
              <div className="w-12 h-12" /><div className="w-12 h-12" /><div className="w-12 h-12" />
              <div className="relative flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold">3{phaseNow>=2?<span className="absolute -bottom-2 -right-2 flex items-center justify-center min-w-6 h-6 px-1 rounded-full border border-[var(--primary)] bg-[var(--primary)] text-white font-mono text-[11px] font-bold">3rd</span>:null}</div>
            </div>
          </div>
          <div className="mt-3 font-mono text-sm">result so far: <strong>{phaseNow>=2?'[1, 2, 3]':phaseNow>=1?'[1, 2]':phaseNow>=0?'[1]':'[]'}</strong></div>

          <div className="mt-4 font-mono text-sm">append happens <strong>before</strong> recursing — that one placement is preorder</div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Same recursion, different append spot, different traversal.</p>
            <p className="mt-1 text-xs">Preorder, inorder and postorder are the same recursive walk. Appending before both child visits gives preorder; between them gives inorder; after both gives postorder.</p>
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
