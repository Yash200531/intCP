'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const STRING = 'abciiidef';
const K = 3;
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

type Speed = 0.5 | 1 | 2;

export default function MaxVowelsAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [vowelCount, setVowelCount] = useState(0);
  const [maxVowels, setMaxVowels] = useState(0);
  const [windowStart, setWindowStart] = useState(-1);
  const [windowEnd, setWindowEnd] = useState(-1);
  const [showInsight, setShowInsight] = useState(false);
  const [cellStates, setCellStates] = useState<string[]>(Array(STRING.length).fill(''));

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

  const setWindowStates = useCallback((start: number, end: number, state: string) => {
    setCellStates((prev) => {
      const next = Array(STRING.length).fill('');
      for (let i = start; i <= end; i++) {
        next[i] = state;
      }
      return next;
    });
  }, []);

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true);
    setInfo('');
    setVowelCount(0);
    setMaxVowels(0);
    setWindowStart(-1);
    setWindowEnd(-1);
    setShowInsight(false);
    setCellStates(Array(STRING.length).fill(''));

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

    let count = 0;
    let maxCount = 0;
    let bestStart = 0;

    // Phase 1: Build the initial window of size K
    tl.call(() => {
      setInfo(`Building initial window of size k=${K}...`);
    });
    tl.to({}, { duration: 0.3 });

    for (let i = 0; i < K; i++) {
      const char = STRING[i];
      const isVowel = VOWELS.has(char);
      if (isVowel) count++;
      const capturedCount = count;
      const capturedI = i;

      tl.call(() => {
        setWindowStart(0);
        setWindowEnd(capturedI);
        setWindowStates(0, capturedI, 'window');
        updateCellState(capturedI, isVowel ? 'vowel-in-window' : 'window');
        setVowelCount(capturedCount);
        setInfo(
          `Adding '${char}' to window. ${isVowel ? 'It\'s a vowel! ' : ''}Vowel count: ${capturedCount}`
        );
      });

      // Scale animation on current cell
      tl.to(cellRefs.current[i]!, { duration: 0.2, scale: 1.15, ease: 'power2.out' });
      tl.to(cellRefs.current[i]!, { duration: 0.15, scale: 1 });
      tl.to({}, { duration: 0.3 });
    }

    // Set initial max
    maxCount = count;
    bestStart = 0;
    const initialMax = maxCount;

    tl.call(() => {
      setMaxVowels(initialMax);
      setInfo(`Initial window complete. Vowel count: ${initialMax}, Max: ${initialMax}`);
    });
    tl.to({}, { duration: 0.5 });

    // Phase 2: Slide the window
    for (let i = K; i < STRING.length; i++) {
      const addChar = STRING[i];
      const removeChar = STRING[i - K];
      const addIsVowel = VOWELS.has(addChar);
      const removeIsVowel = VOWELS.has(removeChar);

      if (addIsVowel) count++;
      if (removeIsVowel) count--;
      if (count > maxCount) {
        maxCount = count;
        bestStart = i - K + 1;
      }

      const capturedCount = count;
      const capturedMax = maxCount;
      const capturedStart = i - K + 1;
      const capturedEnd = i;
      const capturedRemoveIdx = i - K;

      // Highlight the character being removed
      tl.call(() => {
        updateCellState(capturedRemoveIdx, 'leaving');
        setInfo(`Removing '${removeChar}' from window...${removeIsVowel ? ' (vowel removed)' : ''}`);
      });
      tl.to(cellRefs.current[capturedRemoveIdx]!, { duration: 0.2, scale: 0.9, opacity: 0.6 });
      tl.to(cellRefs.current[capturedRemoveIdx]!, { duration: 0.15, scale: 1, opacity: 1 });

      // Highlight the character being added
      tl.call(() => {
        updateCellState(capturedEnd, 'incoming');
        setInfo(`Adding '${addChar}' to window...${addIsVowel ? ' (vowel added!)' : ''}`);
      });
      tl.to(cellRefs.current[capturedEnd]!, { duration: 0.2, scale: 1.15, ease: 'power2.out' });
      tl.to(cellRefs.current[capturedEnd]!, { duration: 0.15, scale: 1 });

      // Update window display
      tl.call(() => {
        setWindowStart(capturedStart);
        setWindowEnd(capturedEnd);
        // Set window cells
        setCellStates(() => {
          const next = Array(STRING.length).fill('');
          for (let j = capturedStart; j <= capturedEnd; j++) {
            next[j] = VOWELS.has(STRING[j]) ? 'vowel-in-window' : 'window';
          }
          return next;
        });
        setVowelCount(capturedCount);
        setMaxVowels(capturedMax);
        setInfo(
          `Window [${capturedStart}..${capturedEnd}]: vowels=${capturedCount}, max=${capturedMax}`
        );
      });

      tl.to({}, { duration: 0.4 });
    }

    // Phase 3: Show the best window
    const finalMax = maxCount;
    const finalBestStart = bestStart;
    const finalBestEnd = bestStart + K - 1;

    tl.call(() => {
      setCellStates(() => {
        const next = Array(STRING.length).fill('');
        for (let j = finalBestStart; j <= finalBestEnd; j++) {
          next[j] = 'answer';
        }
        return next;
      });
      setInfo(
        `Maximum vowels in any window of size ${K}: ${finalMax} (window: "${STRING.slice(finalBestStart, finalBestEnd + 1)}")`
      );
    });

    tl.to({}, { duration: 0.3 });
    tl.call(() => {
      setShowInsight(true);
    });
  }, [isPlaying, speed, updateCellState, setWindowStates]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setVowelCount(0);
    setMaxVowels(0);
    setWindowStart(-1);
    setWindowEnd(-1);
    setShowInsight(false);
    setCellStates(Array(STRING.length).fill(''));

    cellRefs.current.forEach((cell) => {
      if (cell) gsap.set(cell, { clearProps: 'all' });
    });
  }, []);

  const changeSpeed = useCallback((newSpeed: Speed) => {
    setSpeed(newSpeed);
    if (timelineRef.current) {
      timelineRef.current.timeScale(newSpeed);
    }
  }, []);

  const getCellClassName = (state: string, char: string) => {
    const isVowel = VOWELS.has(char);
    const base =
      'flex items-center justify-center w-10 h-10 rounded-md border font-mono text-sm font-semibold transition-colors';
    switch (state) {
      case 'window':
        return `${base} border-blue-400 bg-blue-50 text-blue-800`;
      case 'vowel-in-window':
        return `${base} border-purple-500 bg-purple-100 text-purple-800`;
      case 'incoming':
        return `${base} border-[var(--primary)] bg-orange-50 text-[var(--primary)]`;
      case 'leaving':
        return `${base} border-red-400 bg-red-50 text-red-600`;
      case 'answer':
        return `${base} border-green-500 bg-green-100 text-green-800`;
      default:
        if (isVowel) {
          return `${base} border-purple-200 bg-purple-50/50 text-purple-700`;
        }
        return `${base} border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)]`;
    }
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      {/* Visualization area */}
      <div className="p-6 flex flex-col gap-4">
        {/* String display */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            String: &quot;{STRING}&quot; &nbsp;|&nbsp; k = {K}
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {STRING.split('').map((char, i) => (
              <div
                key={i}
                ref={(el) => { cellRefs.current[i] = el; }}
                className={getCellClassName(cellStates[i], char)}
              >
                {char}
              </div>
            ))}
          </div>
          {/* Index labels */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {STRING.split('').map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-center w-10 h-4 text-[10px] text-[var(--ink-muted-80)] font-mono"
              >
                {i}
              </div>
            ))}
          </div>
        </div>

        {/* Window indicator */}
        {windowStart >= 0 && windowEnd >= 0 && (
          <div className="flex items-center gap-2 text-xs text-[var(--ink-muted-80)]">
            <span className="font-medium">Window:</span>
            <span className="font-mono">
              [{windowStart}..{windowEnd}] = &quot;{STRING.slice(windowStart, windowEnd + 1)}&quot;
            </span>
          </div>
        )}

        {/* Counter displays */}
        <div className="flex gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
              Vowel Count
            </span>
            <span className="font-mono text-lg font-bold text-purple-700">
              {vowelCount}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
              Max Vowels
            </span>
            <span className="font-mono text-lg font-bold text-green-700">
              {maxVowels}
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-3 text-[10px] text-[var(--ink-muted-80)]">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm border border-purple-200 bg-purple-50/50" /> Vowel
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm border border-blue-400 bg-blue-50" /> In window
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm border border-purple-500 bg-purple-100" /> Vowel in window
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm border border-green-500 bg-green-100" /> Best window
          </span>
        </div>

        {/* Step info */}
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {/* Insight message */}
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Fixed-size sliding window.</p>
            <p className="mt-1 text-xs">
              Maintain a window of exactly k characters. When sliding, add the new character and
              remove the old one. Track vowels entering/leaving the window to update the count in
              O(1) per step &mdash; total O(n) time with O(1) space.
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
