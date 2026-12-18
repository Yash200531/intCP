'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const N = 8;

type Step = { x: number; left: number; right: number; info: string };

const STEPS: Step[] = [
  { x: 0, left: 0, right: 36, info: 'n = 8, so the full sum 1+...+8 = 36. For a candidate x, left = sum of numbers before x, right = sum after x. Grow left from left to right.' },
  { x: 1, left: 0, right: 35, info: 'x=1: left = 0 (nothing before it), right = 2+...+8 = 35. Not equal.' },
  { x: 3, left: 3, right: 30, info: 'x=3: left = 1+2 = 3, right = 4+...+8 = 30. Left is far behind.' },
  { x: 5, left: 10, right: 21, info: 'x=5: left = 1+2+3+4 = 10, right = 6+7+8 = 21. Still behind.' },
  { x: 6, left: 15, right: 15, info: 'x=6: left = 1+...+5 = 15, right = 7+8 = 15. Equal — x = 6 is the pivot.' },
  { x: 6, left: 15, right: 15, info: 'Return 6. The check is left == total - left - x. No need to re-sum the right side for every x.' },
];

type Speed = 0.5 | 1 | 2;

export default function BalancePointIntegerAnimation({ problemSlug }: AnimationComponentProps) {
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
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">n = {N} — find x with sum(1..x-1) = sum(x+1..n)</span>
          <div className="mt-3 flex flex-wrap gap-2">
            {[1,2,3,4,5,6,7,8].map((v) => {
              const isX = step !== null && step.x === v;
              const isLeft = step !== null && v < step.x;
              const isRight = step !== null && v > step.x;
              return (
                <div key={v} className={`flex items-center justify-center w-12 h-12 rounded-md border font-mono text-sm font-bold transition-all ${isX ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]' : isLeft ? 'border-green-500 bg-green-100 text-green-900' : isRight ? 'border-blue-400 bg-blue-50 text-blue-900' : 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink)]'}`}>{v}</div>
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-sm">
            <span>total = <strong>36</strong></span>
            <span>left = <strong>{step ? step.left : '-'}</strong></span>
            <span>right = <strong>{step ? step.right : '-'}</strong></span>
            {step && step.left === step.right && step.x > 0 ? <span className="font-bold text-green-800">pivot x = {step.x}</span> : <span className="text-[var(--ink-muted-48)] text-xs">not balanced yet</span>}
          </div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">One running left sum is enough.</p>
            <p className="mt-1 text-xs">total is fixed, so right = total − left − x. Walking x from 1 to n only grows left, which makes the whole scan O(n) time and O(1) space. (The formula x = sqrt(total) also works, but the scan shows the balance idea directly.)</p>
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
