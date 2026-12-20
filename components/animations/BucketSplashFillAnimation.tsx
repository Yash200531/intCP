'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Step { phase: number; value: number; info: string }
const STEPS: Step[] = [
  { phase: 0, value: 0, info: 'Start at (1, 1). The old colour is 1, the new colour is 2. Paint the start cell first — painting is also the visited mark.' },
  { phase: 1, value: 1, info: 'Paint (1, 1) with colour 2. Its neighbours (0, 1) and (1, 0) are still 1, so the splash can spread upward and left.' },
  { phase: 2, value: 2, info: 'From (1, 1) the search reaches (0, 1) above it. Paint (0, 1): now (0, 0) and (0, 2) are reachable 1s.' },
  { phase: 3, value: 4, info: 'Paint (0, 0) and (0, 2). The whole top row is done. Below them, (1, 0) is still 1 and waiting.' },
  { phase: 4, value: 6, info: 'Paint (1, 0), then its downward neighbour (2, 0). That is six repainted cells in total.' },
  { phase: 5, value: 6, info: 'The 1 at (2, 2) never gets reached: every path to it crosses a 0. Final answer: six cells repainted, the isolated 1 stays 1.' },
];
type Speed = 0.5 | 1 | 2;
export default function BucketSplashFillAnimation({ problemSlug }: AnimationComponentProps) {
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

  const grid = [[1, 1, 1], [1, 1, 0], [1, 0, 1]];
  const paintedFor = (phase: number): number[] => {
    if (phase >= 4) return [11, 1, 0, 2, 10, 20];
    if (phase === 3) return [11, 1, 0, 2];
    if (phase === 2) return [11, 1];
    if (phase === 1) return [11];
    return [];
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Splash from (1, 1): paint first, then spread to same-colour neighbours</span>

          <div className="mt-3 flex flex-col gap-2">
            {grid.map((row, r) => (
              <div key={r} className="flex gap-2">
                {row.map((cell, c) => {
                  const paintedCell = step ? paintedFor(step.phase).includes(r * 10 + c) : false;
                  const isStart = r === 1 && c === 1;
                  return (
                    <div key={c} className={`flex items-center justify-center w-12 h-12 rounded-md border font-mono text-base font-bold transition-all ${paintedCell ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.15)] text-[var(--primary)]' : isStart && !step ? 'border-dashed border-[var(--primary)]' : 'border-[var(--hairline)] bg-canvas-parchment'}`}>
                      {paintedCell ? 2 : cell}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-3 font-mono text-sm">repainted = <strong>{step ? step.value : 0}</strong> of 6 connected cells — the isolated 1 at the bottom-right is never reached</div>

        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Painting is visiting.</p>
            <p className="mt-1 text-xs">Recolour a cell before recursing into its neighbours. The new colour doubles as the visited mark, so no separate visited set is needed — unless the new colour equals the old one, which needs a guard at the top.</p>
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
