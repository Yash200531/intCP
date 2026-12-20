'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Step { phase: number; value: number; info: string }
const STEPS: Step[] = [
  { phase: 0, value: 0, info: 'Tree [3, 9, 20, null, null, 15, 7]. The balance promise applies at every node, not just the root — so heights must be checked bottom-up.' },
  { phase: 1, value: 1, info: 'Leaves first: 9, 15 and 7 each have two empty children (height 0 and 0, difference 0). Each leaf returns height 1.' },
  { phase: 2, value: 2, info: 'Node 20: left height 1 (node 15), right height 1 (node 7). Difference 0 — balanced. Return 1 + max(1, 1) = 2.' },
  { phase: 3, value: 3, info: 'Root 3: left height 1 (node 9), right height 2 (node 20). Difference 1 — allowed. Return height 3. No -1 ever appeared, so the tree is balanced: true.' },
];
type Speed = 0.5 | 1 | 2;
export default function BalancedTreeCheckAnimation({ problemSlug }: AnimationComponentProps) {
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

  const levels: (string | null)[][] = [['3'], ['9', '20'], [null, null, '15', '7']];
  const phaseNow = step ? step.phase : -1;
  const heightFor = (label: string): number => {
    if (label === '9' || label === '15' || label === '7') return phaseNow >= 1 ? 1 : 0;
    if (label === '20') return phaseNow >= 2 ? 2 : 0;
    if (label === '3') return phaseNow >= 3 ? 3 : 0;
    return 0;
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Heights return bottom-up; -1 means unbalanced somewhere below</span>

          <div className="mt-3 flex flex-col items-center gap-4">
            {levels.map((level, li) => (
              <div key={li} className="flex justify-center gap-10">
                {level.map((label, i) => label === null ? (
                  <div key={i} className="w-12 h-12" />
                ) : (
                  <div key={i} className="relative flex items-center justify-center w-12 h-12 rounded-full border border-[var(--primary)] bg-[rgba(194,65,12,0.10)] font-mono text-base font-bold transition-all">
                    {label}
                    <span className={`absolute -bottom-2 -right-2 flex items-center justify-center min-w-6 h-6 px-1 rounded-full border font-mono text-[11px] font-bold ${heightFor(label) > 0 ? 'border-[var(--primary)] bg-[var(--primary)] text-white' : 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink-muted-80)]'}`}>h{heightFor(label) > 0 ? heightFor(label) : '?'}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="mt-4 font-mono text-sm">root heights: left <strong>{phaseNow >= 3 ? '1' : '?'}</strong>, right <strong>{phaseNow >= 3 ? '2' : '?'}</strong>, difference <strong>{phaseNow >= 3 ? '1' : '?'}</strong> — root height returned = <strong>{step ? step.value : 0}</strong></div>

        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">One return value carries height and verdict.</p>
            <p className="mt-1 text-xs">height() returns the subtree height, or -1 the moment any node breaks the balance rule. The -1 propagates straight to the root, so isBalanced is just height(root) != -1.</p>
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
