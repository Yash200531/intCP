'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

type Step = { counts: Record<string, number>; idx: number; failed: boolean; info: string };

const STEPS: Step[] = [
  { counts: { a: 2, b: 1, c: 1 }, idx: -1, failed: false, info: 'Count every letter in magazine "aabc": a=2, b=1, c=1. This is the pile of cut-out letters you can spend.' },
  { counts: { a: 1, b: 1, c: 1 }, idx: 0, failed: false, info: 'Note needs first "a": spend one a (2 -> 1).' },
  { counts: { a: 0, b: 1, c: 1 }, idx: 1, failed: false, info: 'Note needs second "a": spend the last a (1 -> 0).' },
  { counts: { a: 0, b: 0, c: 1 }, idx: 2, failed: false, info: 'Note needs "b": spend b (1 -> 0). The whole note "aab" is built, with c left over.' },
  { counts: { a: 0, b: 0, c: 1 }, idx: 2, failed: false, info: 'Return true. If a needed letter ever hits 0 before spending, the answer is false — try note "aa" from magazine "ab": the second a finds count 0.' },
];

type Speed = 0.5 | 1 | 2;

export default function MagazineCutOutNoteAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [step, setStep] = useState<Step | null>(null);
  const [showInsight, setShowInsight] = useState(false);

  useGSAP(() => { return () => { if (timelineRef.current) { timelineRef.current.kill(); timelineRef.current = null; } }; }, { scope: containerRef });

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true); setInfo(''); setStep(STEPS[0]); setShowInsight(false);
    const tl = gsap.timeline({ onComplete: () => setIsPlaying(false) });
    tl.timeScale(speed); timelineRef.current = tl;
    STEPS.forEach((s, idx) => { tl.call(() => { setStep(s); setInfo(s.info); }); tl.to({}, { duration: idx === STEPS.length - 1 ? 0.9 : 0.85 }); });
    tl.call(() => setShowInsight(true));
  }, [isPlaying, speed]);

  const reset = useCallback(() => { if (timelineRef.current) { timelineRef.current.kill(); timelineRef.current = null; } setIsPlaying(false); setInfo(''); setStep(null); setShowInsight(false); }, []);
  const changeSpeed = useCallback((newSpeed: Speed) => { setSpeed(newSpeed); if (timelineRef.current) timelineRef.current.timeScale(newSpeed); }, []);

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">note = &quot;aab&quot;, magazine = &quot;aabc&quot; — spend letters from the pile</span>
          <div className="mt-3 flex flex-wrap gap-2">
            {['a','b','c'].map((ch) => {
              const c = step ? (step.counts[ch] ?? 0) : 0;
              return (
                <div key={ch} className={`flex flex-col items-center justify-center w-16 h-16 rounded-md border font-mono transition-all ${step && c === 0 ? 'border-red-300 bg-red-50 text-red-400' : 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink)]'}`}>
                  <span className="text-xl font-bold">{ch}</span>
                  <span className="text-xs font-bold">× {step ? c : '-'}</span>
                </div>
              );
            })}
            <span className="font-mono text-sm self-center ml-2">note: <strong>a a b</strong>{step && step.idx >= 0 ? ` (spent ${step.idx + 1}/3)` : ''}</span>
          </div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Count the pile, then spend it.</p>
            <p className="mt-1 text-xs">With only lowercase letters, a 26-slot count array replaces a map. Build the magazine counts in O(m), then spend in O(n): any letter needed at count 0 means false. Total O(n + m) time, O(1) extra space (26 counters).</p>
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
