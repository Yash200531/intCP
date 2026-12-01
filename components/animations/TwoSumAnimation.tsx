'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const ARRAY = [2, 7, 11, 15];
const TARGET = 9;

type Speed = 0.5 | 1 | 2;

export default function TwoSumAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [hashMap, setHashMap] = useState<Record<number, number>>({});
  const [result, setResult] = useState<string>(`Target: ${TARGET}`);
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
    setHashMap({});
    setResult(`Target: ${TARGET}`);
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

    const map: Record<number, number> = {};

    ARRAY.forEach((num, i) => {
      const complement = TARGET - num;

      // Highlight current element
      tl.call(() => {
        updateCellState(i, 'incoming');
        setInfo(`i=${i}, nums[i]=${num}, complement=${complement}`);
      });

      // Scale animation on current cell
      tl.to(cellRefs.current[i]!, { duration: 0.25, scale: 1.15, ease: 'power2.out' });
      tl.to(cellRefs.current[i]!, { duration: 0.2, scale: 1 });

      if (map[complement] !== undefined) {
        // Match found
        const matchIdx = map[complement];
        tl.call(() => {
          updateCellState(matchIdx, 'found');
          updateCellState(i, 'found');
          setInfo(`Found! map[${complement}] = ${matchIdx}, i = ${i}`);
          setResult(`Answer: [${matchIdx}, ${i}]`);
          setHashMap({ ...map });
        });
        tl.to(cellRefs.current[matchIdx]!, {
          duration: 0.3,
          backgroundColor: '#b8e6b8',
          borderColor: '#22c55e',
        });
        tl.to(
          cellRefs.current[i]!,
          { duration: 0.3, backgroundColor: '#b8e6b8', borderColor: '#22c55e' },
          '<'
        );
      } else {
        // No match — store in map
        map[num] = i;
        tl.call(() => {
          updateCellState(i, 'stored');
          setInfo(`Complement ${complement} not in map. Storing nums[${i}]=${num} → index ${i}`);
          setHashMap({ ...map });
        });
      }

      // Pause between iterations
      tl.to({}, { duration: 0.4 });
    });

    // Show insight at end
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
    setHashMap({});
    setResult(`Target: ${TARGET}`);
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
        return `${base} border-[var(--primary)] bg-blue-50 text-[var(--primary)]`;
      case 'stored':
        return `${base} border-[var(--hairline)] bg-[var(--canvas-parchment)] text-[var(--ink)]`;
      case 'found':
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
          <span className="text-xs font-medium text-[var(--ink-muted-48)] uppercase tracking-wide">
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

        {/* Target / Result */}
        <div className="font-mono text-sm font-semibold text-[var(--ink)]">{result}</div>

        {/* Hash Map display */}
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-[var(--ink-muted-48)] uppercase tracking-wide">
            Hash Map
          </span>
          <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[20px]">
            {Object.keys(hashMap).length > 0
              ? `{ ${Object.entries(hashMap)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(', ')} }`
              : '{ }'}
          </div>
        </div>

        {/* Step info */}
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {/* Insight message */}
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Check the map before storing the current element.</p>
            <p className="mt-1 text-xs">
              This order prevents matching an element with itself. Each element asks: &quot;Has my
              complement already been seen?&quot;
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
