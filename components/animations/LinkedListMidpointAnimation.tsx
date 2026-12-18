'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const NODES = [1, 2, 3, 4, 5];

type Step = { slow: number; fast: number; info: string };

const STEPS: Step[] = [
  { slow: 0, fast: 0, info: 'slow and fast both start at node 1. Each round fast moves 2 nodes, slow moves 1, so fast covers ground twice as fast.' },
  { slow: 1, fast: 2, info: 'Round 1: slow -> 2, fast -> 3.' },
  { slow: 2, fast: 4, info: 'Round 2: slow -> 3, fast -> 5 (the last node).' },
  { slow: 2, fast: 4, info: 'fast.next is null, so fast cannot move again. Stop: slow is on node 3, the middle.' },
  { slow: 2, fast: 4, info: 'Return node 3. For an even-length list fast would land on null and slow sits on the second middle node — exactly what this problem asks for.' },
];

type Speed = 0.5 | 1 | 2;

export default function LinkedListMidpointAnimation({ problemSlug }: AnimationComponentProps) {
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

  const labelFor = (idx: number): string => {
    if (!step) return '';
    const labels: string[] = [];
    if (step.slow === idx) labels.push('slow');
    if (step.fast === idx) labels.push('fast');
    return labels.join(' / ');
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">head = [1, 2, 3, 4, 5] — fast moves 2 steps per slow step</span>
          <div className="mt-3 flex flex-wrap items-start gap-1">
            {NODES.map((v, i) => (
              <div key={i} className="flex items-start">
                {i > 0 && <span className="font-mono text-lg text-[var(--ink-muted-48)] select-none leading-[48px]">→</span>}
                <div className="flex flex-col items-center gap-1">
                  <div className={`flex items-center justify-center w-12 h-12 rounded-md border font-mono text-sm font-bold transition-all ${step && (step.slow === i || step.fast === i) ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]' : 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink)]'}`}>{v}</div>
                  <span className="text-[10px] font-mono font-bold text-[var(--primary)] min-h-[14px]">{labelFor(i)}</span>
                </div>
              </div>
            ))}
            <span className="font-mono text-lg text-[var(--ink-muted-48)] leading-[48px]">→ null</span>
          </div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Double speed halves the walk.</p>
            <p className="mt-1 text-xs">When fast reaches the end, slow has covered half the list. No counting pass, no array copy: O(n) time, O(1) space. The loop guard checks fast and fast.next before the double step, so odd and even lengths both stop correctly.</p>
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
