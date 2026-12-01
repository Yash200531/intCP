'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const INPUT_STRING = 'abcabcbb';

type Speed = 0.5 | 1 | 2;

interface HashEntry {
  char: string;
  index: number;
}

export default function LongestSubstringAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(-1);
  const [currentLength, setCurrentLength] = useState(0);
  const [maxLength, setMaxLength] = useState(0);
  const [maxStart, setMaxStart] = useState(0);
  const [maxEnd, setMaxEnd] = useState(-1);
  const [hashMap, setHashMap] = useState<HashEntry[]>([]);
  const [showInsight, setShowInsight] = useState(false);
  const [cellStates, setCellStates] = useState<string[]>(Array(INPUT_STRING.length).fill(''));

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

  const setCellRange = useCallback((start: number, end: number, state: string) => {
    setCellStates((prev) => {
      const next = [...prev];
      for (let i = 0; i < next.length; i++) {
        if (i >= start && i <= end) {
          next[i] = state;
        } else if (next[i] !== 'answer') {
          next[i] = '';
        }
      }
      return next;
    });
  }, []);

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true);
    setInfo('');
    setLeft(0);
    setRight(-1);
    setCurrentLength(0);
    setMaxLength(0);
    setMaxStart(0);
    setMaxEnd(-1);
    setHashMap([]);
    setShowInsight(false);
    setCellStates(Array(INPUT_STRING.length).fill(''));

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

    // Simulate the sliding window algorithm
    const chars = INPUT_STRING.split('');
    const map: Record<string, number> = {};
    let l = 0;
    let mx = 0;
    let mxStart = 0;
    let mxEnd = -1;

    for (let r = 0; r < chars.length; r++) {
      const char = chars[r];
      const capturedR = r;
      const capturedChar = char;

      // Step 1: Highlight new right pointer position
      tl.call(() => {
        setRight(capturedR);
        updateCellState(capturedR, 'incoming');
        setInfo(`Expanding: right=${capturedR}, char='${capturedChar}'`);
      });

      tl.to(cellRefs.current[r]!, { duration: 0.2, scale: 1.15, ease: 'power2.out' });
      tl.to(cellRefs.current[r]!, { duration: 0.15, scale: 1 });
      tl.to({}, { duration: 0.3 });

      // Step 2: Check if char already in window
      if (map[char] !== undefined && map[char] >= l) {
        const prevL = l;
        const dupIndex = map[char];
        l = dupIndex + 1;

        const capturedPrevL = prevL;
        const capturedDupIndex = dupIndex;
        const capturedL = l;

        tl.call(() => {
          setInfo(
            `Duplicate '${capturedChar}' found at index ${capturedDupIndex}. Moving left: ${capturedPrevL} → ${capturedL}`
          );
          setLeft(capturedL);
          // Mark cells outside the window
          setCellStates((prev) => {
            const next = [...prev];
            for (let i = capturedPrevL; i < capturedL; i++) {
              next[i] = 'excluded';
            }
            for (let i = capturedL; i <= capturedR; i++) {
              next[i] = 'window';
            }
            return next;
          });
        });

        // Flash the duplicate
        if (cellRefs.current[dupIndex]) {
          tl.to(cellRefs.current[dupIndex]!, {
            duration: 0.25,
            backgroundColor: '#fecaca',
            borderColor: '#ef4444',
          });
          tl.to(cellRefs.current[dupIndex]!, {
            duration: 0.2,
            backgroundColor: '',
            borderColor: '',
          });
        }

        tl.to({}, { duration: 0.3 });
      } else {
        // No duplicate — extend window
        const capturedL = l;
        tl.call(() => {
          setCellStates((prev) => {
            const next = [...prev];
            for (let i = capturedL; i <= capturedR; i++) {
              next[i] = 'window';
            }
            return next;
          });
        });
      }

      // Step 3: Update hash map
      map[char] = r;
      const capturedMap = { ...map };
      const capturedL = l;
      const windowLen = r - l + 1;

      if (windowLen > mx) {
        mx = windowLen;
        mxStart = l;
        mxEnd = r;
      }

      const capturedMx = mx;
      const capturedMxStart = mxStart;
      const capturedMxEnd = mxEnd;
      const capturedWindowLen = windowLen;

      tl.call(() => {
        // Update hash map display
        const entries: HashEntry[] = Object.entries(capturedMap).map(([c, idx]) => ({
          char: c,
          index: idx,
        }));
        setHashMap(entries);
        setCurrentLength(capturedWindowLen);
        setMaxLength(capturedMx);
        setMaxStart(capturedMxStart);
        setMaxEnd(capturedMxEnd);
        setInfo(
          `Window [${capturedL}..${capturedR}] = "${INPUT_STRING.slice(capturedL, capturedR + 1)}", length=${capturedWindowLen}, max=${capturedMx}`
        );
      });

      tl.to({}, { duration: 0.4 });
    }

    // Final: highlight the longest substring
    const finalMxStart = mxStart;
    const finalMxEnd = mxEnd;
    const finalMx = mx;

    tl.call(() => {
      setCellStates((prev) => {
        const next = prev.map(() => '');
        for (let i = finalMxStart; i <= finalMxEnd; i++) {
          next[i] = 'answer';
        }
        return next;
      });
      setInfo(
        `Longest substring without repeating characters: "${INPUT_STRING.slice(finalMxStart, finalMxEnd + 1)}" (length ${finalMx})`
      );
    });

    tl.to({}, { duration: 0.3 });
    tl.call(() => {
      setShowInsight(true);
    });
  }, [isPlaying, speed, updateCellState, setCellRange]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setLeft(0);
    setRight(-1);
    setCurrentLength(0);
    setMaxLength(0);
    setMaxStart(0);
    setMaxEnd(-1);
    setHashMap([]);
    setShowInsight(false);
    setCellStates(Array(INPUT_STRING.length).fill(''));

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
      case 'window':
        return `${base} border-blue-500 bg-blue-50 text-blue-800`;
      case 'excluded':
        return `${base} border-gray-300 bg-gray-100 text-gray-400`;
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
        {/* String character display */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            String: &quot;{INPUT_STRING}&quot;
          </span>
          <div className="flex items-center gap-2">
            {INPUT_STRING.split('').map((char, i) => (
              <div
                key={i}
                ref={(el) => { cellRefs.current[i] = el; }}
                className={getCellClassName(cellStates[i])}
              >
                {char}
              </div>
            ))}
          </div>
          {/* Pointer indicators */}
          <div className="flex items-center gap-2">
            {INPUT_STRING.split('').map((_, i) => (
              <div key={i} className="w-12 text-center text-[10px] font-mono text-[var(--ink-muted-80)]">
                {i === left && i <= right ? 'L' : ''}
                {i === right && i !== left ? 'R' : ''}
                {i === left && i === right ? 'LR' : ''}
              </div>
            ))}
          </div>
        </div>

        {/* Hash Map display */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            Hash Map (char → last index)
          </span>
          <div className="flex flex-wrap gap-2 min-h-[32px]">
            {hashMap.length === 0 ? (
              <span className="text-xs text-gray-400 italic">empty</span>
            ) : (
              hashMap.map((entry) => (
                <span
                  key={entry.char}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--canvas-parchment)] border border-[var(--hairline)] font-mono text-xs"
                >
                  <span className="font-semibold text-[var(--ink)]">&apos;{entry.char}&apos;</span>
                  <span className="text-[var(--ink-muted-80)]">→</span>
                  <span className="text-blue-700">{entry.index}</span>
                </span>
              ))
            )}
          </div>
        </div>

        {/* Window length and max length */}
        <div className="flex gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
              Window Length
            </span>
            <span className="font-mono text-lg font-bold text-[var(--ink)]">
              {currentLength}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
              Max Length
            </span>
            <span className="font-mono text-lg font-bold text-green-700">
              {maxLength}
            </span>
          </div>
        </div>

        {/* Step info */}
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {/* Insight message */}
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Slide, shrink, expand.</p>
            <p className="mt-1 text-xs">
              A hash map tracks the last seen index of each character. When a duplicate is found,
              the left pointer jumps past the previous occurrence &mdash; no need to shrink one step
              at a time. This gives O(n) time with O(min(n, m)) space where m is the character set
              size.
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
