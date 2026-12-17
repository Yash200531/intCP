'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

type Speed = 0.5 | 1 | 2;

/**
 * PalindromeNumberAnimation
 *
 * Visualizes the "reverse half" approach for determining if a number is a palindrome.
 * Shows digits being peeled from x and built into reversedHalf, then highlights the
 * final comparison step.
 */
export default function PalindromeNumberAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [xValue, setXValue] = useState(1221);
  const [reversedHalf, setReversedHalf] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');

  // Digit cells for the number 1221
  const initialDigits = [1, 2, 2, 1];
  const [digitStates, setDigitStates] = useState<('normal' | 'processing' | 'moved')[]>(
    initialDigits.map(() => 'normal')
  );
  const [comparisonResult, setComparisonResult] = useState<'none' | 'match' | 'no-match'>('none');

  const resetState = useCallback(() => {
    setXValue(1221);
    setReversedHalf(0);
    setStatusMessage('');
    setPhase('idle');
    setIsPlaying(false);
    setDigitStates(initialDigits.map(() => 'normal'));
    setComparisonResult('none');
  }, []);

  const { contextSafe } = useGSAP(
    () => {
      // Clean up on unmount
      return () => {
        if (timelineRef.current) {
          timelineRef.current.kill();
        }
      };
    },
    { scope: containerRef }
  );

  // useGSAP requires contextSafe to wrap timeline creation for context cleanup.
  // eslint-disable-next-line react-hooks/refs
  const play = contextSafe(() => {
    if (isPlaying) return;

    // Reset if done
    if (phase === 'done') {
      resetState();
    }

    setIsPlaying(true);
    setPhase('running');

    // Kill any existing timeline
    if (timelineRef.current) {
      timelineRef.current.kill();
    }

    const tl = gsap.timeline({
      onComplete: () => {
        setIsPlaying(false);
        setPhase('done');
      },
    });
    tl.timeScale(speed);
    timelineRef.current = tl;

    // Simulate the algorithm: x = 1221
    // Iteration 1: pop = 1, reversedHalf = 1, x = 122
    // Iteration 2: pop = 2, reversedHalf = 12, x = 12
    // Compare: x == reversedHalf → 12 == 12 → true!

    const steps = [
      { pop: 1, newReversed: 1, newX: 122, digitIdx: 3 },
      { pop: 2, newReversed: 12, newX: 12, digitIdx: 2 },
    ];

    // Initial display
    tl.call(() => {
      setStatusMessage('Starting: x = 1221, reversedHalf = 0');
    });
    tl.to({}, { duration: 0.8 });

    // Iteration steps
    steps.forEach((step, i) => {
      // Highlight digit being processed
      tl.call(() => {
        setDigitStates((prev) => {
          const next = [...prev];
          next[step.digitIdx] = 'processing';
          return next;
        });
        setStatusMessage(`Iteration ${i + 1}: pop = x % 10 = ${step.pop}`);
      });
      tl.to({}, { duration: 0.7 });

      // Move digit to reversed half
      tl.call(() => {
        setDigitStates((prev) => {
          const next = [...prev];
          next[step.digitIdx] = 'moved';
          return next;
        });
        setReversedHalf(step.newReversed);
        setXValue(step.newX);
        setStatusMessage(
          `reversedHalf = ${step.newReversed}, x = ${step.newX}`
        );
      });
      tl.to({}, { duration: 0.7 });
    });

    // Comparison step
    tl.call(() => {
      setStatusMessage('Loop ends: reversedHalf (12) ≥ x (12)');
    });
    tl.to({}, { duration: 0.6 });

    tl.call(() => {
      setStatusMessage('Check: x == reversedHalf → 12 == 12 → true!');
      setComparisonResult('match');
    });
    tl.to({}, { duration: 1.0 });
  });

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    resetState();
  }, [resetState]);

  const changeSpeed = useCallback(
    (newSpeed: Speed) => {
      setSpeed(newSpeed);
      if (timelineRef.current) {
        timelineRef.current.timeScale(newSpeed);
      }
    },
    []
  );

  const getDigitClassName = (state: 'normal' | 'processing' | 'moved') => {
    const base =
      'inline-flex items-center justify-center w-10 h-10 rounded-md text-lg font-mono font-bold border transition-all duration-200';
    switch (state) {
      case 'processing':
        return `${base} border-orange-400 bg-orange-50 text-orange-700 scale-110`;
      case 'moved':
        return `${base} border-gray-300 bg-gray-100 text-gray-400 opacity-50`;
      default:
        return `${base} border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)]`;
    }
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      {/* Visualization Area */}
      <div className="flex flex-col items-center justify-center gap-6 p-6 min-h-[260px]">
        {/* Original number digits */}
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-[var(--ink-muted-80)]">
            x (shrinking)
          </span>
          <div className="flex gap-2">
            {initialDigits.map((digit, idx) => (
              <div key={idx} className={getDigitClassName(digitStates[idx])}>
                {digit}
              </div>
            ))}
          </div>
        </div>

        {/* Values display */}
        <div className="flex items-center gap-8">
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)]">x</span>
            <span className="text-2xl font-mono font-bold text-[var(--ink)]">
              {xValue}
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)]">reversedHalf</span>
            <span className="text-2xl font-mono font-bold text-[var(--primary)]">
              {reversedHalf}
            </span>
          </div>
        </div>

        {/* Comparison result */}
        {comparisonResult !== 'none' && (
          <div
            className={`px-4 py-2 rounded-md font-medium text-sm ${
              comparisonResult === 'match'
                ? 'bg-green-100 text-green-800 border border-green-300'
                : 'bg-red-100 text-red-800 border border-red-300'
            }`}
          >
            {comparisonResult === 'match'
              ? '✓ Palindrome! x == reversedHalf'
              : '✗ Not a palindrome'}
          </div>
        )}

        {/* Status message */}
        {statusMessage && (
          <p className="text-sm text-[var(--ink-muted-80)] font-mono text-center">
            {statusMessage}
          </p>
        )}
      </div>

      {/* Controls */}
      <div className="gsap-controls">
        <button onClick={play} disabled={isPlaying}>
          {phase === 'done' ? '↺ Replay' : '▶ Play'}
        </button>
        <button onClick={reset}>
          Reset
        </button>
        <div className="ml-auto flex items-center gap-1">
          {([0.5, 1, 2] as Speed[]).map((s) => (
            <button
              key={s}
              onClick={() => changeSpeed(s)}
              className={speed === s ? 'active' : ''}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
