'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const ARRAY = [2, 3, 1, 2, 4, 3];
const TARGET = 7;

type Speed = 0.5 | 1 | 2;

export default function MinSizeSubarraySumAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [currentSum, setCurrentSum] = useState(0);
  const [minLength, setMinLength] = useState<number | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [right, setRight] = useState<number | null>(null);
  const [showInsight, setShowInsight] = useState(false);
  const [cellStates, setCellStates] = useState<string[]>(Array(ARRAY.length).fill(''));
  const [answerWindow, setAnswerWindow] = useState<{ start: number; end: number } | null>(null);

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

  const updateCellStates = useCallback((states: string[]) => {
    setCellStates(states);
  }, []);

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true);
    setInfo('');
    setCurrentSum(0);
    setMinLength(null);
    setLeft(null);
    setRight(null);
    setShowInsight(false);
    setAnswerWindow(null);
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

    let l = 0;
    let sum = 0;
    let minLen = Infinity;
    let bestStart = -1;
    let bestEnd = -1;

    // Initial state
    tl.call(() => {
      setLeft(0);
      setInfo(`Initialize: left=0, sum=0, target=${TARGET}`);
    });
    tl.to({}, { duration: 0.4 });

    for (let r = 0; r < ARRAY.length; r++) {
      const capturedR = r;
      const capturedL = l;

      // Expand right pointer
      sum += ARRAY[r];
      const capturedSum = sum;

      tl.call(() => {
        setRight(capturedR);
        setCurrentSum(capturedSum);
        // Build cell states: left to right in window
        const states = Array(ARRAY.length).fill('');
        for (let k = capturedL; k <= capturedR; k++) {
          states[k] = 'window';
        }
        states[capturedR] = 'expanding';
        updateCellStates(states);
        setInfo(`Expand right → r=${capturedR}, add ${ARRAY[capturedR]}. sum=${capturedSum}`);
      });

      // Scale animation on the right cell
      tl.to(cellRefs.current[r]!, { duration: 0.25, scale: 1.15, ease: 'power2.out' });
      tl.to(cellRefs.current[r]!, { duration: 0.2, scale: 1 });
      tl.to({}, { duration: 0.3 });

      // Shrink from left while sum >= target
      while (sum >= TARGET) {
        const windowLen = r - l + 1;
        if (windowLen < minLen) {
          minLen = windowLen;
          bestStart = l;
          bestEnd = r;
        }

        const capturedMinLen = minLen;
        const capturedShrinkL = l;
        const capturedWindowLen = windowLen;
        const capturedSumBefore = sum;

        tl.call(() => {
          setMinLength(capturedMinLen);
          // Show valid window
          const states = Array(ARRAY.length).fill('');
          for (let k = capturedShrinkL; k <= capturedR; k++) {
            states[k] = 'valid';
          }
          states[capturedShrinkL] = 'shrinking';
          updateCellStates(states);
          setInfo(
            `sum=${capturedSumBefore} ≥ ${TARGET}! Window [${capturedShrinkL}..${capturedR}], length=${capturedWindowLen}. minLength=${capturedMinLen}`
          );
        });

        tl.to({}, { duration: 0.4 });

        // Shrink: remove left element
        sum -= ARRAY[l];
        const capturedSumAfter = sum;
        const capturedRemovedVal = ARRAY[l];
        l++;
        const capturedNewL = l;

        tl.call(() => {
          setLeft(capturedNewL);
          setCurrentSum(capturedSumAfter);
          const states = Array(ARRAY.length).fill('');
          for (let k = capturedNewL; k <= capturedR; k++) {
            states[k] = 'window';
          }
          updateCellStates(states);
          setInfo(
            `Shrink left → remove ${capturedRemovedVal}. left=${capturedNewL}, sum=${capturedSumAfter}`
          );
        });

        // Visual feedback for shrinking
        if (cellRefs.current[l - 1]) {
          tl.to(cellRefs.current[l - 1]!, {
            duration: 0.2,
            opacity: 0.5,
          });
          tl.to(cellRefs.current[l - 1]!, {
            duration: 0.2,
            opacity: 1,
          });
        }

        tl.to({}, { duration: 0.3 });
      }
    }

    // Final highlight: mark the minimum valid window
    const capturedBestStart = bestStart;
    const capturedBestEnd = bestEnd;
    const capturedMinLen = minLen;

    tl.call(() => {
      if (capturedBestStart >= 0) {
        const states = Array(ARRAY.length).fill('');
        for (let k = capturedBestStart; k <= capturedBestEnd; k++) {
          states[k] = 'answer';
        }
        updateCellStates(states);
        setAnswerWindow({ start: capturedBestStart, end: capturedBestEnd });
        setInfo(
          `Minimum window: [${capturedBestStart}..${capturedBestEnd}], length=${capturedMinLen}. Sum=${ARRAY.slice(capturedBestStart, capturedBestEnd + 1).reduce((a, b) => a + b, 0)} ≥ ${TARGET}`
        );
      } else {
        setInfo(`No valid subarray found with sum ≥ ${TARGET}.`);
      }
    });

    // Show insight at end
    tl.to({}, { duration: 0.3 });
    tl.call(() => {
      setShowInsight(true);
    });
  }, [isPlaying, speed, updateCellStates]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setCurrentSum(0);
    setMinLength(null);
    setLeft(null);
    setRight(null);
    setShowInsight(false);
    setAnswerWindow(null);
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

  const getCellClassName = (state: string) => {
    const base =
      'flex items-center justify-center w-12 h-12 rounded-md border font-mono text-sm font-semibold transition-colors';
    switch (state) {
      case 'expanding':
        return `${base} border-[var(--primary)] bg-blue-50 text-[var(--primary)]`;
      case 'window':
        return `${base} border-blue-500 bg-blue-50 text-blue-800`;
      case 'valid':
        return `${base} border-emerald-500 bg-emerald-50 text-emerald-800`;
      case 'shrinking':
        return `${base} border-red-400 bg-red-50 text-red-700`;
      case 'answer':
        return `${base} border-green-500 bg-green-100 text-green-800`;
      default:
        return `${base} border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)]`;
    }
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      {/* Visualization area */}
      <div className="p-6 flex flex-col gap-4">
        {/* Target display */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted-48)] uppercase tracking-wide">
            Target
          </span>
          <span className="font-mono text-sm font-bold text-[var(--ink)] px-2 py-0.5 rounded bg-[var(--canvas-parchment)] border border-[var(--hairline)]">
            {TARGET}
          </span>
        </div>

        {/* Array display with pointer indicators */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted-48)] uppercase tracking-wide">
            Array
          </span>
          <div className="flex items-center gap-2">
            {ARRAY.map((num, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <div
                  ref={(el) => { cellRefs.current[i] = el; }}
                  className={getCellClassName(cellStates[i])}
                >
                  {num}
                </div>
                <div className="flex gap-0.5 h-4">
                  {left === i && (
                    <span className="text-[10px] font-bold text-blue-600">L</span>
                  )}
                  {right === i && (
                    <span className="text-[10px] font-bold text-[var(--primary)]">R</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* State displays */}
        <div className="flex gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-48)] uppercase tracking-wide">
              Current Sum
            </span>
            <span className="font-mono text-lg font-bold text-[var(--ink)]">
              {currentSum}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-48)] uppercase tracking-wide">
              Min Length
            </span>
            <span className="font-mono text-lg font-bold text-green-700">
              {minLength !== null ? minLength : '∞'}
            </span>
          </div>
        </div>

        {/* Step info */}
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {/* Insight message */}
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Variable sliding window — expand and shrink.</p>
            <p className="mt-1 text-xs">
              Expand the right pointer to grow the window sum. Once sum ≥ target, shrink from the
              left to find the minimum length. This runs in O(n) time because each element is
              added and removed at most once.
            </p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="gsap-controls">
        <button
          onClick={play}
          disabled={isPlaying}
          aria-label="Play animation"
        >
          ▶ Play
        </button>
        <button
          onClick={reset}
          aria-label="Reset animation"
        >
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
