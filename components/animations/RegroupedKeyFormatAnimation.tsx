'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Step { phase: number; value: number; info: string }
const STEPS: Step[] = [
  { phase: 0, value: 0, info: 'Input key 5F3Z-2e-9-w with k = 4. The old dashes and mixed case get in the way — first normalise the key, then regroup it.' },
  { phase: 1, value: 0, info: 'Clean step: drop every dash and uppercase every letter. The cleaned key is 5F3Z2E9W — eight characters, no separators.' },
  { phase: 2, value: 4, info: 'Grouping is anchored at the right, so walk backwards. Take W, 9, E, 2 — four characters from the right end. That is one full group of k = 4.' },
  { phase: 3, value: 4, info: 'Count reached k and characters remain ahead, so insert a dash. In the backwards buffer it reads W9E2 followed by a dash.' },
  { phase: 4, value: 8, info: 'Take the remaining Z, 3, F, 5 from the right. Count hits k exactly at the first character, so no dash goes in front. Reverse the buffer: 5F3Z-2E9W.' },
];
type Speed = 0.5 | 1 | 2;
export default function RegroupedKeyFormatAnimation({ problemSlug }: AnimationComponentProps) {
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

  const cleaned = '5F3Z2E9W';
  const phaseNow = step ? step.phase : -1;

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Clean the key, then group four characters at a time from the right</span>

          <div className="mt-3 flex flex-col gap-2 font-mono text-sm">
            <div><span className="text-[var(--ink-muted-80)]">input&nbsp;&nbsp;</span><strong>5F3Z-2e-9-w</strong></div>
            <div className={phaseNow >= 1 ? '' : 'opacity-30'}><span className="text-[var(--ink-muted-80)]">cleaned&nbsp;</span>
              {cleaned.split('').map((ch, i) => {
                const fromRight = cleaned.length - 1 - i;
                const taken = phaseNow >= 2 && fromRight < 4;
                const takenSecond = phaseNow >= 4 && fromRight < 8;
                return <span key={i} className={`px-1 rounded ${takenSecond ? 'bg-[rgba(194,65,12,0.15)] text-[var(--primary)] font-bold' : taken ? 'bg-green-100 text-green-700 font-bold' : ''}`}>{ch}</span>;
              })}
            </div>
            <div className={phaseNow >= 2 ? '' : 'opacity-30'}><span className="text-[var(--ink-muted-80)]">backwards</span>&nbsp;{phaseNow >= 2 ? (phaseNow >= 4 ? 'W9E2-Z3F5' : 'W9E2-') : '····'}</div>
            <div className={phaseNow >= 4 ? 'text-[var(--primary)] font-bold' : 'opacity-30'}><span className="text-[var(--ink-muted-80)]">reversed&nbsp;</span>{phaseNow >= 4 ? '5F3Z-2E9W' : '····'}</div>
          </div>
          <div className="mt-3 font-mono text-sm">taken from the right = <strong>{step ? step.value : 0}</strong> of 8 — the short first group is simply what remains after grouping from the right</div>

        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Grouping direction is the problem.</p>
            <p className="mt-1 text-xs">A short first group always means count from the right. Build backwards, insert a dash every k characters (guarded so no leading dash appears), then reverse.</p>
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
