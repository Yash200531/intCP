'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const NUMS = [2, 6, 3, 4, 5, 7, 23, 12];

type Step = { idx: number; count: number; found: boolean; info: string };

const STEPS: Step[] = [
  { idx: -1, count: 0, found: false, info: 'Scan left to right keeping count = number of consecutive odds seen so far. An even number resets count to 0.' },
  { idx: 0, count: 0, info: 'nums[0]=2 is even, so count stays 0.', found: false },
  { idx: 1, count: 0, found: false, info: 'nums[1]=6 is even, count stays 0.' },
  { idx: 2, count: 1, found: false, info: 'nums[2]=3 is odd, count = 1.' },
  { idx: 3, count: 0, found: false, info: 'nums[3]=4 is even — the run breaks, count resets to 0.' },
  { idx: 4, count: 1, found: false, info: 'nums[4]=5 is odd, count = 1.' },
  { idx: 5, count: 2, found: false, info: 'nums[5]=7 is odd, count = 2.' },
  { idx: 6, count: 3, found: true, info: 'nums[6]=23 is odd, count = 3. Three consecutive odds found — return true without scanning the rest.' },
];

type Speed = 0.5 | 1 | 2;

export default function TripleOddRunCheckAnimation({ problemSlug }: AnimationComponentProps) {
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
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">nums = [2, 6, 3, 4, 5, 7, 23, 12] — count consecutive odds, reset on even</span>
          <div className="mt-3 flex flex-wrap gap-2">
            {NUMS.map((v, i) => {
              const isIdx = step !== null && step.idx === i;
              const inRun = step !== null && !step.found && v % 2 === 1 && i <= step.idx && i > step.idx - step.count && step.count > 0;
              const inWin = step?.found && i >= 4 && i <= 6;
              return (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div className={`flex items-center justify-center min-w-12 px-2 h-12 rounded-md border font-mono text-sm font-bold transition-all ${inWin ? 'border-green-500 bg-green-100 text-green-900' : isIdx ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]' : inRun ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.06)]' : 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink)]'}`}>{v}</div>
                  <span className="text-[10px] font-mono text-[var(--ink-muted-48)]">[{i}] {v % 2 === 1 ? 'odd' : 'even'}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-sm">
            <span>count = <strong>{step ? step.count : '-'}</strong></span>
            {step?.found ? <span className="font-bold text-green-800">answer = true</span> : <span className="text-[var(--ink-muted-48)] text-xs">not yet</span>}
          </div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">One counter, reset on every even.</p>
            <p className="mt-1 text-xs">The only state is how many odds are in a row right now. Odd increments, even resets to zero, and reaching 3 returns immediately. One pass, O(1) space — and if the scan ends first, the answer is false.</p>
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
