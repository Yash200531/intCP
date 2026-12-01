'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const ARRAY = [1, 1, 0, 1, 1, 1];

type Speed = 0.5 | 1 | 2;

export default function MaxConsecutiveOnesAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [currentCount, setCurrentCount] = useState(0);
  const [maxCount, setMaxCount] = useState(0);
  const [showInsight, setShowInsight] = useState(false);
  const [cellStates, setCellStates] = useState<string[]>(Array(ARRAY.length).fill(''));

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

  const updateCellState = useCallback((index: number, state: string) => {
    setCellStates((prev) => {
      const next = [...prev];
      next[index] = state;
      return next;
    });
  }, []);

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true);
    setInfo('');
    setCurrentCount(0);
    setMaxCount(0);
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

    let cur = 0;
    let mx = 0;

    ARRAY.forEach((num, i) => {
      // Highlight current element being processed
      tl.call(() => {
        updateCellState(i, 'incoming');
        setInfo(`i=${i}, nums[i]=${num}`);
      });

      // Scale animation on current cell
      tl.to(cellRefs.current[i]!, { duration: 0.25, scale: 1.15, ease: 'power2.out' });
      tl.to(cellRefs.current[i]!, { duration: 0.2, scale: 1 });

      if (num === 1) {
        cur++;
        if (cur > mx) mx = cur;
        const capturedCur = cur;
        const capturedMx = mx;

        tl.call(() => {
          updateCellState(i, 'streak');
          setCurrentCount(capturedCur);
          setMaxCount(capturedMx);
          setInfo(`i=${i}, nums[i]=1 → streak continues. currentCount=${capturedCur}, maxCount=${capturedMx}`);
        });
      } else {
        const prevCur = cur;
        cur = 0;
        const capturedMx = mx;

        tl.call(() => {
          updateCellState(i, 'reset');
          setCurrentCount(0);
          setMaxCount(capturedMx);
          setInfo(`i=${i}, nums[i]=0 → reset streak from ${prevCur} to 0. maxCount=${capturedMx}`);
        });

        // Visual feedback for reset: flash red
        tl.to(cellRefs.current[i]!, {
          duration: 0.3,
          backgroundColor: '#fecaca',
          borderColor: '#ef4444',
        });
        tl.to(cellRefs.current[i]!, {
          duration: 0.2,
          backgroundColor: '',
          borderColor: '',
        });
      }

      // Pause between iterations
      tl.to({}, { duration: 0.4 });
    });

    // Final highlight: mark the longest streak
    const capturedMx = mx;
    tl.call(() => {
      setInfo(`Maximum consecutive ones: ${capturedMx}`);
      // Find the longest streak and highlight it
      let bestStart = 0;
      let bestLen = 0;
      let streakStart = 0;
      let streakLen = 0;
      for (let j = 0; j < ARRAY.length; j++) {
        if (ARRAY[j] === 1) {
          if (streakLen === 0) streakStart = j;
          streakLen++;
          if (streakLen > bestLen) {
            bestLen = streakLen;
            bestStart = streakStart;
          }
        } else {
          streakLen = 0;
        }
      }
      setCellStates((prev) => {
        const next = [...prev];
        for (let j = bestStart; j < bestStart + bestLen; j++) {
          next[j] = 'answer';
        }
        return next;
      });
    });

    // Show insight at end
    tl.to({}, { duration: 0.3 });
    tl.call(() => {
      setShowInsight(true);
    });
  }, [isPlaying, speed, updateCellState]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setCurrentCount(0);
    setMaxCount(0);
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

  const getCellClassName = (state: string) => {
    const base =
      'flex items-center justify-center w-12 h-12 rounded-md border font-mono text-sm font-semibold transition-colors';
    switch (state) {
      case 'incoming':
        return `${base} border-[var(--primary)] bg-orange-50 text-[var(--primary)]`;
      case 'streak':
        return `${base} border-blue-500 bg-blue-50 text-blue-800`;
      case 'reset':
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
        {/* Array display */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            Array
          </span>
          <div className="flex items-center gap-2">
            {ARRAY.map((num, i) => (
              <div
                key={i}
                ref={(el) => { cellRefs.current[i] = el; }}
                className={getCellClassName(cellStates[i])}
              >
                {num}
              </div>
            ))}
          </div>
        </div>

        {/* Counter displays */}
        <div className="flex gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
              Current Count
            </span>
            <span className="font-mono text-lg font-bold text-[var(--ink)]">
              {currentCount}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
              Max Count
            </span>
            <span className="font-mono text-lg font-bold text-green-700">
              {maxCount}
            </span>
          </div>
        </div>

        {/* Step info */}
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {/* Insight message */}
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Count, reset, repeat.</p>
            <p className="mt-1 text-xs">
              Each 1 extends the streak. Each 0 resets it back to 0. The max is tracked along the
              way &mdash; simple and efficient with O(n) time and O(1) space.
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
