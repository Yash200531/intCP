'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const INITIAL_CHARS = ['h', 'e', 'l', 'l', 'o'];

type Speed = 0.5 | 1 | 2;

export default function ReverseStringAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [pointerDisplay, setPointerDisplay] = useState('left=0, right=4');
  const [chars, setChars] = useState<string[]>([...INITIAL_CHARS]);
  const [showInsight, setShowInsight] = useState(false);
  const [cellStates, setCellStates] = useState<string[]>(Array(INITIAL_CHARS.length).fill(''));
  const [leftPointer, setLeftPointer] = useState(0);
  const [rightPointer, setRightPointer] = useState(INITIAL_CHARS.length - 1);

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

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true);
    setInfo('');
    setShowInsight(false);
    setPointerDisplay('left=0, right=4');
    setLeftPointer(0);
    setRightPointer(INITIAL_CHARS.length - 1);

    const workingChars = [...INITIAL_CHARS];
    setChars([...workingChars]);
    setCellStates(Array(INITIAL_CHARS.length).fill(''));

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

    let left = 0;
    let right = INITIAL_CHARS.length - 1;

    while (left < right) {
      const l = left;
      const r = right;

      // Highlight the two pointers
      tl.call(() => {
        setCellStates((prev) => {
          const next = Array(INITIAL_CHARS.length).fill('');
          next[l] = 'pointer-left';
          next[r] = 'pointer-right';
          return next;
        });
        setLeftPointer(l);
        setRightPointer(r);
        setPointerDisplay(`left=${l}, right=${r}`);
        setInfo(`Swap "${workingChars[l]}" ↔ "${workingChars[r]}"`);
      });

      // Scale up both cells to indicate selection
      tl.to(cellRefs.current[l]!, { duration: 0.2, scale: 1.15, ease: 'power2.out' }, '+=0.1');
      tl.to(cellRefs.current[r]!, { duration: 0.2, scale: 1.15, ease: 'power2.out' }, '<');

      // Animate crossing: left moves right, right moves left
      const cellWidth = 56; // w-12 (48px) + gap-2 (8px)
      const distance = (r - l) * cellWidth;

      tl.to(cellRefs.current[l]!, {
        duration: 0.4,
        x: distance,
        ease: 'power2.inOut',
      });
      tl.to(
        cellRefs.current[r]!,
        {
          duration: 0.4,
          x: -distance,
          ease: 'power2.inOut',
        },
        '<'
      );

      // Perform the swap in data and reset positions
      tl.call(() => {
        const tmp = workingChars[l];
        workingChars[l] = workingChars[r];
        workingChars[r] = tmp;
        setChars([...workingChars]);

        // Clear GSAP transforms since we updated the content
        if (cellRefs.current[l]) gsap.set(cellRefs.current[l]!, { x: 0, scale: 1 });
        if (cellRefs.current[r]) gsap.set(cellRefs.current[r]!, { x: 0, scale: 1 });

        // Mark swapped cells as done
        setCellStates((prev) => {
          const next = [...prev];
          next[l] = 'swapped';
          next[r] = 'swapped';
          return next;
        });
      });

      // Pause between swaps
      tl.to({}, { duration: 0.3 });

      left++;
      right--;
    }

    // If odd length, mark middle element
    if (left === right) {
      const mid = left;
      tl.call(() => {
        setLeftPointer(mid);
        setRightPointer(mid);
        setPointerDisplay(`left=${mid}, right=${mid} — pointers met!`);
        setInfo('Pointers have met in the middle. Done!');
        setCellStates((prev) => {
          const next = [...prev];
          next[mid] = 'swapped';
          return next;
        });
      });
    } else {
      tl.call(() => {
        setPointerDisplay('Reversed!');
        setInfo(`Result: ["${workingChars.join('","')}"]`);
      });
    }

    // Show insight
    tl.call(() => {
      setShowInsight(true);
    });
  }, [isPlaying, speed]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setChars([...INITIAL_CHARS]);
    setPointerDisplay('left=0, right=4');
    setLeftPointer(0);
    setRightPointer(INITIAL_CHARS.length - 1);
    setShowInsight(false);
    setCellStates(Array(INITIAL_CHARS.length).fill(''));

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
      case 'pointer-left':
        return `${base} border-[var(--primary)] bg-blue-50 text-[var(--primary)]`;
      case 'pointer-right':
        return `${base} border-blue-500 bg-blue-50 text-blue-700`;
      case 'swapped':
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
            Character Array
          </span>
          <div className="flex items-center gap-2 relative">
            {chars.map((char, i) => (
              <div
                key={i}
                ref={(el) => { cellRefs.current[i] = el; }}
                className={getCellClassName(cellStates[i])}
              >
                &quot;{char}&quot;
              </div>
            ))}
          </div>
        </div>

        {/* Pointer indicators */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-sm bg-[var(--primary)]" />
            <span className="text-xs text-[var(--ink-muted-80)]">Left pointer</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-sm bg-blue-500" />
            <span className="text-xs text-[var(--ink-muted-80)]">Right pointer</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-sm bg-green-500" />
            <span className="text-xs text-[var(--ink-muted-80)]">Swapped</span>
          </div>
        </div>

        {/* Pointer display */}
        <div className="font-mono text-sm font-semibold text-[var(--ink)]">
          {pointerDisplay}
        </div>

        {/* Step info */}
        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {/* Insight message */}
        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Two pointers, one swap at a time.</p>
            <p className="mt-1 text-xs">
              Each swap puts two characters in their final position. The pointers keep moving
              inward until they cross. Time: O(N), Space: O(1).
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
