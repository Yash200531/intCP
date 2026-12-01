'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const ARRAY = [1, 12, -5, -6, 50, 3];
const K = 4;

type Speed = 0.5 | 1 | 2;

type CellState = '' | 'window' | 'entering' | 'leaving' | 'winner';

export default function MaxAverageSubarrayAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [currentSum, setCurrentSum] = useState<number | null>(null);
  const [maxSum, setMaxSum] = useState<number | null>(null);
  const [finalResult, setFinalResult] = useState<string | null>(null);
  const [cellStates, setCellStates] = useState<CellState[]>(Array(ARRAY.length).fill(''));
  const [showInsight, setShowInsight] = useState(false);

  // Clean up timeline on unmount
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

  const setCellStatesRange = useCallback((states: CellState[]) => {
    setCellStates(states);
  }, []);

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true);
    setInfo('');
    setCurrentSum(null);
    setMaxSum(null);
    setFinalResult(null);
    setShowInsight(false);
    setCellStates(Array(ARRAY.length).fill(''));

    // Reset any inline GSAP styles
    cellRefs.current.forEach((cell) => {
      if (cell) gsap.set(cell, { clearProps: 'all' });
    });

    const tl = gsap.timeline({
      onComplete: () => {
        setIsPlaying(false);
      },
    });
    tl.timeScale(speed);
    timelineRef.current = tl;

    // Step 1: Compute initial window sum of first K elements
    let windowSum = 0;
    for (let i = 0; i < K; i++) {
      windowSum += ARRAY[i];
    }
    let bestSum = windowSum;
    let bestStart = 0;

    // Animate initial window
    tl.call(() => {
      const states: CellState[] = Array(ARRAY.length).fill('');
      for (let i = 0; i < K; i++) {
        states[i] = 'window';
      }
      setCellStatesRange(states);
      setCurrentSum(windowSum);
      setMaxSum(windowSum);
      setInfo(`Initial window [0..${K - 1}]: sum = ${windowSum}`);
    });

    // Scale animation on initial window cells
    for (let i = 0; i < K; i++) {
      tl.to(cellRefs.current[i]!, { duration: 0.15, scale: 1.1, ease: 'power2.out' }, '<0.05');
    }
    tl.to(cellRefs.current.slice(0, K).filter(Boolean), { duration: 0.2, scale: 1 });
    tl.to({}, { duration: 0.6 });

    // Step 2: Slide the window
    for (let i = K; i < ARRAY.length; i++) {
      const leaving = i - K;
      const entering = i;
      windowSum = windowSum - ARRAY[leaving] + ARRAY[entering];

      const localWindowSum = windowSum;

      // Highlight entering and leaving
      tl.call(() => {
        const states: CellState[] = Array(ARRAY.length).fill('');
        // Current window (excluding leaving, including entering)
        for (let j = leaving + 1; j <= entering; j++) {
          states[j] = 'window';
        }
        states[leaving] = 'leaving';
        states[entering] = 'entering';
        setCellStatesRange(states);
        setInfo(
          `Slide: remove arr[${leaving}]=${ARRAY[leaving]}, add arr[${entering}]=${ARRAY[entering]}`
        );
        setCurrentSum(localWindowSum);
      });

      // Animate leaving cell
      tl.to(cellRefs.current[leaving]!, {
        duration: 0.3,
        scale: 0.9,
        opacity: 0.6,
        ease: 'power2.in',
      });

      // Animate entering cell
      tl.to(
        cellRefs.current[entering]!,
        { duration: 0.3, scale: 1.15, ease: 'power2.out' },
        '<'
      );
      tl.to(cellRefs.current[entering]!, { duration: 0.2, scale: 1 });
      tl.to(cellRefs.current[leaving]!, { duration: 0.2, scale: 1, opacity: 1 });

      // Update max if needed
      if (windowSum > bestSum) {
        bestSum = windowSum;
        bestStart = leaving + 1;
        const newBest = bestSum;
        tl.call(() => {
          setMaxSum(newBest);
          setInfo(`Window [${leaving + 1}..${entering}]: sum = ${localWindowSum} → New max!`);
        });
      } else {
        const currentBest = bestSum;
        tl.call(() => {
          setInfo(`Window [${leaving + 1}..${entering}]: sum = ${localWindowSum}`);
          setMaxSum(currentBest);
        });
      }

      tl.to({}, { duration: 0.5 });
    }

    // Step 3: Highlight the winning window
    const winStart = bestStart;
    const winEnd = bestStart + K - 1;
    const finalBest = bestSum;

    tl.call(() => {
      const states: CellState[] = Array(ARRAY.length).fill('');
      for (let j = winStart; j <= winEnd; j++) {
        states[j] = 'winner';
      }
      setCellStatesRange(states);
      setCurrentSum(finalBest);
      setMaxSum(finalBest);
      setFinalResult(`maxAverage = ${finalBest} / ${K} = ${(finalBest / K).toFixed(2)}`);
      setInfo(`Best window: [${winStart}..${winEnd}] with sum = ${finalBest}`);
    });

    // Animate winner cells
    for (let j = winStart; j <= winEnd; j++) {
      tl.to(
        cellRefs.current[j]!,
        { duration: 0.3, scale: 1.12, ease: 'elastic.out(1,0.5)' },
        '<0.05'
      );
    }
    tl.to(cellRefs.current.slice(winStart, winEnd + 1).filter(Boolean), {
      duration: 0.3,
      scale: 1,
    });

    // Show insight
    tl.call(() => {
      setShowInsight(true);
    });
  }, [isPlaying, speed, setCellStatesRange]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setCurrentSum(null);
    setMaxSum(null);
    setFinalResult(null);
    setShowInsight(false);
    setCellStates(Array(ARRAY.length).fill(''));

    cellRefs.current.forEach((cell) => {
      if (cell) gsap.set(cell, { clearProps: 'all' });
    });
  }, []);

  const changeSpeed = useCallback(
    (newSpeed: Speed) => {
      setSpeed(newSpeed);
      if (timelineRef.current) {
        timelineRef.current.timeScale(newSpeed);
      }
    },
    []
  );

  const getCellClassName = (state: CellState) => {
    const base =
      'flex items-center justify-center w-12 h-12 rounded-md border font-mono text-sm font-semibold transition-colors';
    switch (state) {
      case 'window':
        return `${base} border-[var(--primary)] bg-orange-50 text-[var(--primary)]`;
      case 'entering':
        return `${base} border-blue-500 bg-blue-50 text-blue-700`;
      case 'leaving':
        return `${base} border-gray-400 bg-gray-100 text-gray-500`;
      case 'winner':
        return `${base} border-green-500 bg-green-100 text-green-800`;
      default:
        return `${base} border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)]`;
    }
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      {/* Visualization area */}
      <div className="p-6 flex flex-col gap-4">
        {/* Array display */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            Array (k={K})
          </span>
          <div className="flex items-center gap-2">
            {ARRAY.map((num, i) => (
              <div
                key={i}
                ref={(el) => {
                  cellRefs.current[i] = el;
                }}
                className={getCellClassName(cellStates[i])}
              >
                {num}
              </div>
            ))}
          </div>
        </div>

        {/* Sum display */}
        <div className="flex gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
              Current Sum
            </span>
            <span className="font-mono text-sm font-semibold text-[var(--ink)]">
              {currentSum !== null ? currentSum : '—'}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
              Max Sum
            </span>
            <span className="font-mono text-sm font-semibold text-green-700">
              {maxSum !== null ? maxSum : '—'}
            </span>
          </div>
        </div>

        {/* Final result */}
        {finalResult && (
          <div className="font-mono text-sm font-semibold text-green-700">{finalResult}</div>
        )}

        {/* Step info */}
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs text-[var(--ink-muted-80)]">
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-sm border border-[var(--primary)] bg-orange-50" />
            Window
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-sm border border-blue-500 bg-blue-50" />
            Entering
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-sm border border-gray-400 bg-gray-100" />
            Leaving
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-sm border border-green-500 bg-green-100" />
            Best
          </span>
        </div>

        {/* Insight message */}
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">
              Fixed sliding window: slide by subtracting the leaving element and adding the entering
              element.
            </p>
            <p className="mt-1 text-xs">
              No need to recompute the entire window sum each time — just update incrementally in
              O(1) per slide. Total time complexity: O(n).
            </p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="gsap-controls">
        <button onClick={play} disabled={isPlaying} aria-label="Play animation">
          ▶ Play
        </button>
        <button onClick={reset} aria-label="Reset animation">
          ↺ Reset
        </button>
        <div className="ml-auto flex items-center gap-1">
          {([0.5, 1, 2] as Speed[]).map((s) => (
            <button
              key={s}
              onClick={() => changeSpeed(s)}
              className={speed === s ? 'active' : ''}
              aria-label={`Set speed to ${s}x`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
