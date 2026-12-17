'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

type Step = {
  slots: (number | null)[];
  front: number;
  rear: number; // next write slot
  size: number;
  result: string;
  info: string;
};

const STEPS: Step[] = [
  { slots: [null, null, null], front: 0, rear: 0, size: 0, result: '', info: 'Capacity k = 3. front = rear = 0 and size = 0: the ring is empty. rear always points at the next free slot.' },
  { slots: [1, null, null], front: 0, rear: 1, size: 1, result: 'enQueue(1) = true', info: 'enQueue(1): size < k, so write at rear (slot 0), then rear = (0 + 1) % 3 = 1. size = 1.' },
  { slots: [1, 2, null], front: 0, rear: 2, size: 2, result: 'enQueue(2) = true', info: 'enQueue(2): write at slot 1, rear = 2. size = 2.' },
  { slots: [1, 2, 3], front: 0, rear: 0, size: 3, result: 'enQueue(3) = true', info: 'enQueue(3): write at slot 2, rear = (2 + 1) % 3 = 0 (wraps around). size = 3. rear == front here does NOT mean empty — size = 3 means full.' },
  { slots: [1, 2, 3], front: 0, rear: 0, size: 3, result: 'enQueue(4) = false', info: 'enQueue(4): size == k, so the queue is full. Nothing changes and it returns false.' },
  { slots: [1, 2, 3], front: 0, rear: 0, size: 3, result: 'Rear() = 3', info: 'Rear(): the last written slot is (front + size - 1) % 3 = (0 + 3 - 1) % 3 = 2, holding 3. isFull() is also true right now.' },
  { slots: [null, 2, 3], front: 1, rear: 0, size: 2, result: 'deQueue() = true', info: 'deQueue(): remove slot 0 (value 1), front = (0 + 1) % 3 = 1, size = 2. Slot 0 is now free for reuse.' },
  { slots: [null, 2, 3], front: 1, rear: 0, size: 2, result: 'Front() = 2', info: 'Front(): read slot front = 1, holding 2 — the oldest value still queued.' },
  { slots: [4, 2, 3], front: 1, rear: 1, size: 3, result: 'enQueue(4) = true', info: 'enQueue(4): rear is 0, the freed slot, so 4 wraps around into slot 0. rear = 1, size = 3. Physical slots [4, 2, 3] read logically from front as 2, 3, 4.' },
  { slots: [4, 2, 3], front: 1, rear: 1, size: 3, result: 'Rear() = 4', info: 'Rear(): (front + size - 1) % 3 = (1 + 3 - 1) % 3 = 0, holding 4. The wrap is invisible to the caller: FIFO order 2, 3, 4 is preserved. Every operation is O(1).' },
];

type Speed = 0.5 | 1 | 2;

export default function RingBufferQueueAnimation({ problemSlug }: AnimationComponentProps) {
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

  const labelFor = (i: number): string => {
    if (!step) return '';
    const labels: string[] = [];
    if (step.front === i) labels.push('front');
    if (step.rear === i) labels.push('rear');
    return labels.join(' / ');
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            fixed slots[3] — indices wrap with % 3, so after slot 2 comes slot 0
          </span>
          <div className="mt-3 flex flex-wrap items-start gap-3">
            {[0, 1, 2].map((i) => {
              const v = step ? step.slots[i] : null;
              const isFront = step !== null && step.front === i && step.size > 0;
              const isRear = step !== null && step.rear === i;
              return (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div className={`flex items-center justify-center w-16 h-16 rounded-md border font-mono text-xl font-bold transition-all ${v === null ? 'border-dashed border-[var(--hairline)] bg-canvas-parchment text-[var(--ink-muted-48)]' : isFront ? 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]' : 'border-green-500 bg-green-100 text-green-900'}`}>
                    {v === null ? '_' : v}
                  </div>
                  <span className="text-[10px] font-mono text-[var(--ink-muted-48)]">slot [{i}]</span>
                  <span className={`text-[10px] font-mono font-bold min-h-[14px] ${isRear && isFront ? 'text-[var(--primary)]' : 'text-[var(--primary)]'}`}>{labelFor(i)}</span>
                </div>
              );
            })}
            <span className="font-mono text-xs text-[var(--ink-muted-48)] leading-[64px]">↺ wrap</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-sm">
            <span>size = <strong>{step ? step.size : '-'}</strong></span>
            {step && step.result ? <span className="font-bold text-blue-800">{step.result}</span> : <span className="text-[var(--ink-muted-48)] text-xs">no operation yet</span>}
          </div>
        </div>
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">A size counter ends the full-vs-empty guessing game.</p>
            <p className="mt-1 text-xs">
              When the ring is full, rear wraps back onto front — exactly like an empty ring. front and
              rear alone cannot tell those cases apart, so keep size: empty is size == 0, full is
              size == k. rear is superfluous given front and size (that is how Rear() computes its
              slot), but tracking the next write slot keeps enQueue a one-liner. O(1) time, O(k) space.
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
