'use client';
import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';
gsap.registerPlugin(useGSAP);
interface Row { ch: string; count: number; pairs: number; used: number }
const ROWS: Row[] = [
  { ch: 'a', count: 1, pairs: 0, used: 1 },
  { ch: 'b', count: 1, pairs: 0, used: 1 },
  { ch: 'c', count: 4, pairs: 2, used: 4 },
  { ch: 'd', count: 2, pairs: 1, used: 2 },
];
interface Step { upto: number; total: number; info: string }
const STEPS: Step[] = [
  { upto: -1, total: 0, info: 's = "abccccdd". Count first: a=1, b=1, c=4, d=2. A palindrome mirrors pairs around a centre, so even parts form two equal halves.' },
  { upto: 1, total: 0, info: 'a and b appear once each: no pair. One of them can still be the single centre letter later.' },
  { upto: 2, total: 4, info: 'c appears 4 times = 2 pairs. Pairs contribute 2 x 2 = 4 letters (two on each side).' },
  { upto: 3, total: 6, info: 'd appears 2 times = 1 pair, adding 2 more letters. Paired letters so far: 6.' },
  { upto: 3, total: 7, info: 'Leftover single letter becomes the centre: 6 + 1 = 7. One built palindrome: "dccaccd". Return 7.' },
];
type Speed = 0.5 | 1 | 2;
export default function PalindromeFromLettersAnimation({ problemSlug }: AnimationComponentProps) {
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
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">s = abccccdd — pairs mirror, at most one centre</span>
          <div className="mt-3 flex flex-col gap-2">
            {ROWS.map((r, i) => {
              const active = step !== null && i <= step.upto;
              return (
                <div key={r.ch} className="flex items-center gap-3 font-mono text-sm">
                  <span className={`flex items-center justify-center w-9 h-9 rounded-md border font-bold ${active ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]' : 'border-[var(--hairline)] bg-canvas-parchment'}`}>{r.ch}</span>
                  <span>count {r.count}</span>
                  <span className="text-[var(--ink-muted-80)]">{active ? `${r.pairs} pair(s) -> ${r.used} letters used` : 'not counted yet'}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-3 font-mono text-sm">longest length = <strong>{step ? step.total : '-'}</strong><span className="text-[var(--ink-muted-80)] text-xs ml-3">built: dccaccd</span></div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{step ? step.info : ''}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Even counts pair up; one odd letter can sit in the middle.</p>
            <p className="mt-1 text-xs">Equivalently: length minus (number of odd counts), plus 1 if any odd count exists. Case matters: A and a are different letters.</p>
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
