'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

type Step = {
  current: string | null;
  heights: Record<string, number>;
  info: string;
};

const STEPS: Step[] = [
  { current: '3', heights: {}, info: 'Start at the root (3). Depth-first search finishes children before their parent, so heights bubble up from the leaves.' },
  { current: '9', heights: {}, info: 'Go left to 9. Both children of 9 are null, and a null tree has height 0.' },
  { current: '9', heights: { '9': 1 }, info: 'Height of 9 = 1 + max(height(null)=0, height(null)=0) = 1. The leaf is done.' },
  { current: '20', heights: { '9': 1 }, info: 'Back up to the root, then go right to 20. Its children are 15 and 7.' },
  { current: '15', heights: { '9': 1, '15': 1 }, info: '15 is a leaf: height = 1 + max(0, 0) = 1.' },
  { current: '7', heights: { '9': 1, '15': 1, '7': 1 }, info: '7 is also a leaf: height = 1. Now both children of 20 are known.' },
  { current: '20', heights: { '9': 1, '15': 1, '7': 1, '20': 2 }, info: 'Height of 20 = 1 + max(height(15)=1, height(7)=1) = 2.' },
  { current: '3', heights: { '9': 1, '15': 1, '7': 1, '20': 2, '3': 3 }, info: 'Height of the root = 1 + max(height(9)=1, height(20)=2) = 3. That is the answer: the longest root-to-leaf chain has 3 nodes.' },
];

type Speed = 0.5 | 1 | 2;

function NodeBox({ value, current, height }: { value: string; current: boolean; height?: number }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`flex items-center justify-center w-12 h-12 rounded-full border font-mono text-sm font-bold transition-all ${current ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]' : height !== undefined ? 'border-green-500 bg-green-100 text-green-900' : 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink)]'}`}>
        {value}
      </div>
      <span className={`text-[10px] font-mono font-bold min-h-[14px] ${height !== undefined ? 'text-green-700' : 'text-[var(--ink-muted-48)]'}`}>
        {height !== undefined ? `h=${height}` : ''}
      </span>
    </div>
  );
}

export default function TreeHeightMeasureAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [step, setStep] = useState<Step | null>(null);
  const [showInsight, setShowInsight] = useState(false);

  useGSAP(() => {
    return () => {
      if (timelineRef.current) { timelineRef.current.kill(); timelineRef.current = null; }
    };
  }, { scope: containerRef });

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true); setInfo(''); setStep(STEPS[0]); setShowInsight(false);
    const tl = gsap.timeline({ onComplete: () => setIsPlaying(false) });
    tl.timeScale(speed); timelineRef.current = tl;
    STEPS.forEach((s, idx) => {
      tl.call(() => { setStep(s); setInfo(s.info); });
      tl.to({}, { duration: idx === STEPS.length - 1 ? 0.9 : 0.85 });
    });
    tl.call(() => setShowInsight(true));
  }, [isPlaying, speed]);

  const reset = useCallback(() => {
    if (timelineRef.current) { timelineRef.current.kill(); timelineRef.current = null; }
    setIsPlaying(false); setInfo(''); setStep(null); setShowInsight(false);
  }, []);

  const changeSpeed = useCallback((newSpeed: Speed) => {
    setSpeed(newSpeed);
    if (timelineRef.current) timelineRef.current.timeScale(newSpeed);
  }, []);

  const h = (v: string) => (step ? step.heights[v] : undefined);

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            root = [3, 9, 20, null, null, 15, 7] — each node returns 1 + taller child height
          </span>
          <div className="mt-4 flex flex-col items-center gap-3">
            <NodeBox value="3" current={step?.current === '3'} height={h('3')} />
            <div className="flex gap-16">
              <NodeBox value="9" current={step?.current === '9'} height={h('9')} />
              <div className="flex flex-col items-center gap-2">
                <NodeBox value="20" current={step?.current === '20'} height={h('20')} />
                <div className="flex gap-4">
                  <NodeBox value="15" current={step?.current === '15'} height={h('15')} />
                  <NodeBox value="7" current={step?.current === '7'} height={h('7')} />
                </div>
              </div>
            </div>
          </div>
          <div className="mt-2 font-mono text-sm">
            answer = <strong>{h('3') !== undefined ? h('3') : '-'}</strong>
            <span className="text-[var(--ink-muted-48)] text-xs"> (null height = 0)</span>
          </div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Children first, parent adds one.</p>
            <p className="mt-1 text-xs">
              A leaf is not special-cased: it is 1 + max(0, 0). Every node returns its subtree
              height to its caller, so when the root returns, its value is the longest downward
              chain. Recursive depth uses O(h) stack space; time visits every node once, O(n).
            </p>
          </div>
        )}
      </div>
      <div className="gsap-controls">
        <button onClick={play} disabled={isPlaying} aria-label="Play animation">▶ Play</button>
        <button onClick={reset} aria-label="Reset animation">↺ Reset</button>
        <div className="ml-auto flex items-center gap-1">
          {([0.5, 1, 2] as Speed[]).map((s) => (
            <button key={s} onClick={() => changeSpeed(s)} className={speed === s ? 'active' : ''} aria-label={`Set speed to ${s}x`}>{s}x</button>
          ))}
        </div>
      </div>
    </div>
  );
}
