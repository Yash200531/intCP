'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Step { phase: number; value: number; info: string }
const STEPS: Step[] = [
  { phase: 0, value: 0, info: 'Input "God Ding". Two jobs: split into words, then flip each word alone. Word order must not change.' },
  { phase: 1, value: 2, info: 'Split gives ["God", "Ding"]. Reverse the first word only: God -> doG. Nothing is prepended before the first word.' },
  { phase: 2, value: 4, info: 'Reverse the second word: Ding -> gniD, and add one space before it.' },
  { phase: 3, value: 7, info: 'Join gives "doG gniD" (7 characters). The words kept their places — only their insides flipped.' }
];
type Speed = 0.5 | 1 | 2;
export default function EachWordBackwardsAnimation({ problemSlug }: AnimationComponentProps) {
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
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Flip inside each word; never move the words themselves</span>

          <div className="mt-3 flex flex-col gap-2 font-mono text-sm">
            <div><span className="text-[var(--ink-muted-80)]">input&nbsp;&nbsp;</span><strong>&quot;God Ding&quot;</strong></div>
            <div className={phaseNow>=1?'':'opacity-30'}><span className="text-[var(--ink-muted-80)]">word 1&nbsp;</span><strong className={phaseNow>=1?'text-[var(--primary)]':''}>God {'->'} doG</strong></div>
            <div className={phaseNow>=2?'':'opacity-30'}><span className="text-[var(--ink-muted-80)]">word 2&nbsp;</span><strong className={phaseNow>=2?'text-[var(--primary)]':''}>Ding {'->'} gniD</strong></div>
            <div className={phaseNow>=3?'text-[var(--primary)] font-bold':'opacity-30'}><span className="text-[var(--ink-muted-80)]">joined&nbsp;</span>{phaseNow>=3?'"doG gniD"':'····'}</div>
          </div>
          <div className="mt-3 font-mono text-sm">word order unchanged — only the letters inside each word flipped</div>

          <div className="mt-4 font-mono text-sm">characters copied so far = <strong>{step ? step.value : 0}</strong> of 7 (two words plus their space)</div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Decompose, then flip the pieces.</p>
            <p className="mt-1 text-xs">Splitting first turns this into the easy per-word reversal you already know. Reversing the whole string would also flip the word order — a different problem.</p>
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
