'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Step { phase: number; value: number; info: string }
const STEPS: Step[] = [
  { phase: 0, value: 0, info: 'A small island on a 2 by 2 grid: three land cells and one water cell. Do not trace the outline — count exposed sides cell by cell.' },
  { phase: 1, value: 2, info: 'Cell (0, 0): up and left are off the grid, so those two sides count. Right and down are land — shared sides add nothing. Total 2.' },
  { phase: 2, value: 5, info: 'Cell (0, 1): up and right are off the grid, down faces water — three exposed sides. Total 5. Left is shared with (0, 0).' },
  { phase: 3, value: 8, info: 'Cell (1, 0): down and left are off the grid, right faces water — three more sides. Total 8. The water cell contributes nothing. Perimeter = 8.' },
];
type Speed = 0.5 | 1 | 2;
export default function IslandEdgeMeasureAnimation({ problemSlug }: AnimationComponentProps) {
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

  const grid = [[1, 1], [1, 0]];
  const phaseNow = step ? step.phase : -1;
  const contribFor = (r: number, c: number): number => {
    if (r === 0 && c === 0) return phaseNow >= 1 ? 2 : 0;
    if (r === 0 && c === 1) return phaseNow >= 2 ? 3 : 0;
    if (r === 1 && c === 0) return phaseNow >= 3 ? 3 : 0;
    return 0;
  };
  const isCurrent = (r: number, c: number): boolean => {
    if (phaseNow === 1) return r === 0 && c === 0;
    if (phaseNow === 2) return r === 0 && c === 1;
    if (phaseNow === 3) return r === 1 && c === 0;
    return false;
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Count exposed sides: a side counts when the neighbour across it is off-grid or water</span>

          <div className="mt-3 flex flex-col gap-2">
            {grid.map((row, r) => (
              <div key={r} className="flex gap-2">
                {row.map((cell, c) => {
                  const contrib = contribFor(r, c);
                  const current = isCurrent(r, c);
                  return (
                    <div key={c} className="flex flex-col items-center gap-1">
                      <div className={`flex items-center justify-center w-16 h-16 rounded-md border font-mono text-lg font-bold transition-all ${cell === 1 ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]' : 'border-dashed border-[var(--hairline)] text-[var(--ink-muted-80)]'} ${current ? 'ring-2 ring-[var(--primary)]' : ''}`}>
                        {cell === 1 ? 'land' : 'water'}
                      </div>
                      <span className="font-mono text-xs">{contrib > 0 ? '+' + contrib : '·'}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-3 font-mono text-sm">perimeter = <strong>{step ? step.value : 0}</strong> — shared sides between two land cells are counted by neither cell</div>

        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Count contributions, not shapes.</p>
            <p className="mt-1 text-xs">Every land cell inspects its four neighbours. A side adds 1 exactly when the neighbour is off the grid or water. Interior shared edges add 0 from both sides.</p>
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
