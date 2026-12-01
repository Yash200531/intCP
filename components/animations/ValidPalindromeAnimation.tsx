'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const INPUT_STRING = 'A man, a plan, a canal: Panama';
const CHARS = INPUT_STRING.split('');

type Speed = 0.5 | 1 | 2;

type CellState = '' | 'pointer-left' | 'pointer-right' | 'skipped' | 'matched' | 'comparing';

function isAlphanumeric(ch: string): boolean {
  return /^[a-zA-Z0-9]$/.test(ch);
}

export default function ValidPalindromeAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [cellStates, setCellStates] = useState<CellState[]>(Array(CHARS.length).fill(''));
  const [leftIdx, setLeftIdx] = useState(0);
  const [rightIdx, setRightIdx] = useState(CHARS.length - 1);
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

  const updateCellState = useCallback((index: number, state: CellState) => {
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
    setShowInsight(false);
    setCellStates(Array(CHARS.length).fill(''));
    setLeftIdx(0);
    setRightIdx(CHARS.length - 1);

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

    let left = 0;
    let right = CHARS.length - 1;

    // Animate the two-pointer convergence
    while (left < right) {
      // Skip non-alphanumeric on left
      while (left < right && !isAlphanumeric(CHARS[left])) {
        const idx = left;
        tl.call(() => {
          updateCellState(idx, 'skipped');
          setLeftIdx(idx + 1);
          setInfo(`Skipping non-alphanumeric '${CHARS[idx]}' at left=${idx}`);
        });
        tl.to({}, { duration: 0.25 });
        left++;
      }

      // Skip non-alphanumeric on right
      while (left < right && !isAlphanumeric(CHARS[right])) {
        const idx = right;
        tl.call(() => {
          updateCellState(idx, 'skipped');
          setRightIdx(idx - 1);
          setInfo(`Skipping non-alphanumeric '${CHARS[idx]}' at right=${idx}`);
        });
        tl.to({}, { duration: 0.25 });
        right--;
      }

      if (left >= right) break;

      // Compare characters
      const l = left;
      const r = right;
      const leftChar = CHARS[l].toLowerCase();
      const rightChar = CHARS[r].toLowerCase();

      // Highlight comparing
      tl.call(() => {
        updateCellState(l, 'comparing');
        updateCellState(r, 'comparing');
        setLeftIdx(l);
        setRightIdx(r);
        setInfo(`Comparing '${CHARS[l]}' (left=${l}) vs '${CHARS[r]}' (right=${r})`);
      });
      tl.to({}, { duration: 0.3 });

      if (leftChar === rightChar) {
        // Match
        tl.call(() => {
          updateCellState(l, 'matched');
          updateCellState(r, 'matched');
          setInfo(`'${leftChar}' == '${rightChar}' → Match!`);
        });
        if (cellRefs.current[l]) {
          tl.to(cellRefs.current[l]!, { duration: 0.2, scale: 1.15, ease: 'power2.out' });
          tl.to(cellRefs.current[l]!, { duration: 0.15, scale: 1 });
        }
        if (cellRefs.current[r] && l !== r) {
          tl.to(cellRefs.current[r]!, { duration: 0.2, scale: 1.15, ease: 'power2.out' }, '<0.05');
          tl.to(cellRefs.current[r]!, { duration: 0.15, scale: 1 }, '<0.15');
        }
      }

      tl.to({}, { duration: 0.3 });

      left++;
      right--;
    }

    // Final state
    tl.call(() => {
      setInfo('Pointers crossed — it is a palindrome!');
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
    setShowInsight(false);
    setCellStates(Array(CHARS.length).fill(''));
    setLeftIdx(0);
    setRightIdx(CHARS.length - 1);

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
      'flex items-center justify-center w-7 h-8 rounded text-xs font-mono font-semibold transition-colors border';
    switch (state) {
      case 'skipped':
        return `${base} border-gray-300 bg-gray-100 text-gray-400 opacity-50`;
      case 'comparing':
        return `${base} border-[var(--primary)] bg-blue-50 text-[var(--primary)]`;
      case 'matched':
        return `${base} border-green-500 bg-green-100 text-green-800`;
      case 'pointer-left':
      case 'pointer-right':
        return `${base} border-blue-400 bg-blue-50 text-blue-700`;
      default:
        return `${base} border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)]`;
    }
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      {/* Visualization area */}
      <div className="p-6 flex flex-col gap-4">
        {/* Title */}
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-[var(--ink-muted-48)] uppercase tracking-wide">
            Input String
          </span>
          <div className="font-mono text-xs text-[var(--ink-muted-80)]">
            &quot;{INPUT_STRING}&quot;
          </div>
        </div>

        {/* Character array display */}
        <div className="flex flex-wrap gap-1">
          {CHARS.map((ch, i) => (
            <div key={i} className="flex flex-col items-center gap-0.5">
              <div
                ref={(el) => { cellRefs.current[i] = el; }}
                className={getCellClassName(cellStates[i])}
              >
                {ch === ' ' ? '␣' : ch}
              </div>
              {/* Pointer indicators */}
              <div className="text-[9px] font-mono h-3 leading-3">
                {i === leftIdx && i === rightIdx ? 'L R' : i === leftIdx ? 'L' : i === rightIdx ? 'R' : ''}
              </div>
            </div>
          ))}
        </div>

        {/* Pointer info */}
        <div className="font-mono text-sm font-semibold text-[var(--ink)]">
          left={leftIdx}, right={rightIdx}
        </div>

        {/* Step info */}
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {/* Insight message */}
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Skip non-alphanumeric, then compare.</p>
            <p className="mt-1 text-xs">
              Two pointers converge from both ends, skipping non-alphanumeric characters.
              If all valid character pairs match, the string is a palindrome. O(N) time, O(1) space.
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
