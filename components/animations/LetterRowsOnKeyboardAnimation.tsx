'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Step { phase: number; value: number; info: string }
const STEPS: Step[] = [
  { phase: 0, value: 0, info: 'Three keyboard rows, four words to test. Stamp every letter with its row number once: q row 0, a row 1, z row 2, and so on.' },
  { phase: 1, value: 0, info: 'Hello: H sits on row 1, but the next letter e is on row 0. One mismatch is enough — reject Hello.' },
  { phase: 2, value: 1, info: 'Alaska: A, l, a, s, k, a are all on row 1. Every letter agrees — keep Alaska.' },
  { phase: 3, value: 2, info: 'Dad: D, a, d are all on row 1. Keep Dad. Two words kept so far.' },
  { phase: 4, value: 2, info: 'Peace: P and e are row 0, but a is row 1. Reject Peace. Final answer: Alaska and Dad, in input order.' },
];
type Speed = 0.5 | 1 | 2;
export default function LetterRowsOnKeyboardAnimation({ problemSlug }: AnimationComponentProps) {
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

  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  const words = ['Hello', 'Alaska', 'Dad', 'Peace'];
  const phaseNow = step ? step.phase : -1;
  const statusFor = (word: string): string => {
    if (word === 'Hello') return phaseNow >= 1 ? 'rejected' : 'pending';
    if (word === 'Alaska') return phaseNow >= 2 ? 'kept' : 'pending';
    if (word === 'Dad') return phaseNow >= 3 ? 'kept' : 'pending';
    if (word === 'Peace') return phaseNow >= 4 ? 'rejected' : 'pending';
    return 'pending';
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">One row per word: stamp each letter with its row, then compare</span>

          <div className="mt-3 flex flex-col gap-1">
            {rows.map((row, ri) => (
              <div key={ri} className="flex gap-1">
                {row.split('').map((ch, i) => (
                  <div key={i} className="flex items-center justify-center w-7 h-7 rounded border border-[var(--hairline)] bg-canvas-parchment font-mono text-xs font-bold uppercase">{ch}</div>
                ))}
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {words.map((word) => {
              const status = statusFor(word);
              return (
                <span key={word} className={`px-3 py-1 rounded-full border font-mono text-sm font-bold transition-all ${status === 'kept' ? 'border-green-500 bg-green-50 text-green-700' : status === 'rejected' ? 'border-red-300 bg-red-50 text-red-500 line-through' : 'border-[var(--hairline)] bg-canvas-parchment'}`}>
                  {word}{status === 'kept' ? ' ✓' : status === 'rejected' ? ' ✗' : ''}
                </span>
              );
            })}
          </div>
          <div className="mt-3 font-mono text-sm">kept = <strong>{step ? step.value : 0}</strong> — a word survives only when every letter reports the row of its first letter</div>

        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">The first letter sets the standard.</p>
            <p className="mt-1 text-xs">Precompute rowOf[26] once, lowercase every letter at lookup, and compare each letter to the row of the first letter. One mismatch rejects the word.</p>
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
