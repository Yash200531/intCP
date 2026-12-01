'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const NUMS = [3, 2, 1, 5, 6, 4];
const K = 2;

type Speed = 0.5 | 1 | 2;

function sortDesc(arr: number[]): number[] {
  return [...arr].sort((a, b) => b - a);
}

export default function KthLargestHeapAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const heapRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [heap, setHeap] = useState<number[]>([]);
  const [processed, setProcessed] = useState(0);
  const [evicted, setEvicted] = useState<number | null>(null);
  const [currNum, setCurrNum] = useState<number | null>(null);
  const [answer, setAnswer] = useState<number | null>(null);
  const [showInsight, setShowInsight] = useState(false);

  useGSAP(
    () => {
      return () => {
        if (timelineRef.current) {
          timelineRef.current.kill();
          timelineRef.current = null;
        }
      };
    },
    { scope: containerRef }
  );

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true);
    setInfo('');
    setHeap([]);
    setProcessed(0);
    setEvicted(null);
    setCurrNum(null);
    setAnswer(null);
    setShowInsight(false);

    const tl = gsap.timeline({
      onComplete: () => setIsPlaying(false),
    });
    tl.timeScale(speed);
    timelineRef.current = tl;

    const workingHeap: number[] = [];

    NUMS.forEach((num, i) => {
      // Simulate: push num, then evict root if size > K (min-heap of size K)
      workingHeap.push(num);
      let evict: number | null = null;
      if (workingHeap.length > K) {
        workingHeap.sort((a, b) => a - b); // min first
        evict = workingHeap.shift()!;
      } else {
        workingHeap.sort((a, b) => a - b);
      }
      const snapshot = [...workingHeap];
      const capturedEvict = evict;

      tl.call(() => {
        setCurrNum(num);
        setEvicted(null);
        setInfo(`num = ${num} → offer to the min-heap.`);
      });
      tl.to(heapRefs.current[i]!, { duration: 0.2, scale: 1.12, ease: 'power2.out' });
      tl.to(heapRefs.current[i]!, { duration: 0.15, scale: 1 });

      if (capturedEvict !== null) {
        tl.call(() => {
          setEvicted(capturedEvict);
          setInfo(`Heap grew past k=${K} → evict the root (smallest): ${capturedEvict}. It can't be in the top ${K}.`);
        });
        tl.to({}, { duration: 0.45 });
      }

      const rootVal = snapshot[0];
      tl.call(() => {
        setHeap(snapshot);
        setProcessed(i + 1);
        setEvicted(null);
        setInfo(`Heap now holds the top-${K} so far: [${snapshot.join(', ')}]. Root (kth largest) = ${rootVal}.`);
      });
      tl.to({}, { duration: 0.45 });
    });

    const finalRoot = workingHeap[0];
    tl.to({}, { duration: 0.3 });
    tl.call(() => {
      setCurrNum(null);
      setAnswer(finalRoot);
      setInfo(`Done. The heap = [${workingHeap.join(', ')}] holds the ${K} largest values. Root = ${finalRoot}, the ${K}th largest.`);
    });
    tl.call(() => setShowInsight(true));
  }, [isPlaying, speed]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setHeap([]);
    setProcessed(0);
    setEvicted(null);
    setCurrNum(null);
    setAnswer(null);
    setShowInsight(false);
    heapRefs.current.forEach((c) => {
      if (c) gsap.set(c, { clearProps: 'all' });
    });
  }, []);

  const changeSpeed = useCallback((newSpeed: Speed) => {
    setSpeed(newSpeed);
    if (timelineRef.current) timelineRef.current.timeScale(newSpeed);
  }, []);

  const numClass = (i: number) => {
    const base =
      'flex items-center justify-center w-11 h-11 rounded-md border font-mono text-sm font-semibold transition-colors';
    const done = i < processed;
    if (done) return `${base} border-[var(--hairline)] bg-canvas-parchment text-[var(--ink-muted-48)]`;
    if (i === processed) return `${base} border-[var(--primary)] bg-orange-100 text-[var(--primary)]`;
    return `${base} border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)]`;
  };

  const topK = sortDesc(heap);

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            Stream (k = {K})
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {NUMS.map((n, i) => (
              <div
                key={i}
                ref={(el) => { heapRefs.current[i] = el; }}
                className={numClass(i)}
              >
                {n}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-10">
          {/* Min-heap as sorted boxes, root highlighted */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
              Min-Heap (size ≤ {K}) — root on top
            </span>
            <div className="flex flex-col gap-1 items-center w-24">
              {heap.length === 0 && <span className="text-xs text-[var(--ink-muted-48)]">empty</span>}
              {heap.map((v, i) => (
                <div
                  key={`${v}-${i}`}
                  className={`flex items-center justify-center w-12 h-10 rounded-md border font-mono text-sm font-bold transition-all ${
                    i === 0
                      ? 'border-[var(--primary)] bg-orange-100 text-[var(--primary)]'
                      : 'border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)]'
                  }`}
                >
                  {v}
                </div>
              ))}
              <span className="text-[10px] font-mono text-[var(--ink-muted-48)]">
                {heap.length > 0 ? `↑ root = kth largest = ${heap[0]}` : ''}
              </span>
            </div>
          </div>

          {/* Evicted display */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
              Evicted
            </span>
            <div
              className={`flex items-center justify-center w-12 h-10 rounded-md border font-mono text-sm font-bold transition-all ${
                evicted !== null
                  ? 'border-red-400 bg-red-100 text-red-700'
                  : 'border-dashed border-[var(--hairline)] bg-canvas-parchment text-[var(--ink-muted-48)]'
              }`}
            >
              {evicted !== null ? evicted : '—'}
            </div>
            <span className="text-[10px] font-mono text-[var(--ink-muted-48)] max-w-[120px]">
              too small for top-{K}
            </span>
          </div>

          {/* Current top-k list */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
              Top {K} so far
            </span>
            <div className="flex items-center gap-1.5">
              {topK.length === 0 && <span className="text-xs text-[var(--ink-muted-48)]">—</span>}
              {topK.map((v, i) => (
                <div
                  key={`${v}-${i}`}
                  className="flex items-center justify-center w-10 h-10 rounded-md border border-green-500 bg-green-100 font-mono text-sm font-bold text-green-800"
                >
                  {v}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">
              A min-heap of size k tracks the k largest.
            </p>
            <p className="mt-1 text-xs">
              The root is the weakest member of the elite — the kth largest. Evictions keep the heap at
              size k, so each element costs O(log k): O(N log k) total, O(k) space. Perfect for streams.
            </p>
          </div>
        )}
      </div>

      <div className="gsap-controls">
        <button onClick={play} disabled={isPlaying} aria-label="Play animation">▶ Play</button>
        <button onClick={reset} aria-label="Reset animation">↺ Reset</button>
        <div className="ml-auto flex items-center gap-1">
          {([0.5, 1, 2] as Speed[]).map((s) => (
            <button key={s} onClick={() => changeSpeed(s)} className={speed === s ? 'active' : ''} aria-label={`Set speed to ${s}x`}>
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
