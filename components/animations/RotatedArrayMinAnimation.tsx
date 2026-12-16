'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const NUMS = [4, 5, 6, 7, 0, 1, 2];

type Step = { left: number; right: number; mid: number; info: string };

const STEPS: Step[] = [
  {
    left: 0,
    right: 6,
    mid: 3,
    info: 'left=0 (4), right=6 (2), mid=3 (7). nums[mid] > nums[right], so the minimum is in the right half → left = mid + 1 = 4.',
  },
  {
    left: 4,
    right: 6,
    mid: 5,
    info: 'left=4 (0), right=6 (2), mid=5 (1). nums[mid] <= nums[right], so the minimum is in the left half (including mid) → right = mid = 5.',
  },
  {
    left: 4,
    right: 5,
    mid: 4,
    info: 'left=4 (0), right=5 (1), mid=4 (0). nums[mid] <= nums[right] → right = mid = 4.',
  },
  {
    left: 4,
    right: 4,
    mid: 4,
    info: 'left == right == 4. The search space has shrunk to one element — nums[4] = 0 is the minimum.',
  },
];

type Speed = 0.5 | 1 | 2;

export default function RotatedArrayMinAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [step, setStep] = useState<Step | null>(null);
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
    setInfo('Binary search on the rotated array: compare nums[mid] with nums[right].');
    setStep(null);
    setAnswer(null);
    setShowInsight(false);

    const tl = gsap.timeline({ onComplete: () => setIsPlaying(false) });
    tl.timeScale(speed);
    timelineRef.current = tl;

    STEPS.forEach((s, idx) => {
      const isLast = idx === STEPS.length - 1;
      tl.call(() => {
        setStep(s);
        setInfo(s.info);
        if (isLast) setAnswer(NUMS[s.left]);
      });
      tl.to({}, { duration: isLast ? 0.9 : 0.8 });
    });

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
    setStep(null);
    setAnswer(null);
    setShowInsight(false);
  }, []);

  const changeSpeed = useCallback((newSpeed: Speed) => {
    setSpeed(newSpeed);
    if (timelineRef.current) timelineRef.current.timeScale(newSpeed);
  }, []);

  const labelFor = (i: number): string => {
    if (!step) return '';
    const labels: string[] = [];
    if (i === step.left) labels.push('left');
    if (i === step.right && step.right !== step.left) labels.push('right');
    if (i === step.mid && i !== step.left && i !== step.right) labels.push('mid');
    return labels.join('/');
  };

  const boxClass = (i: number): string => {
    if (answer !== null && i === 4) return 'border-green-600 bg-green-100 text-green-900';
    if (step && i === step.mid) return 'border-[var(--primary)] bg-[rgba(194,65,12,0.12)] text-[var(--primary)]';
    if (step && (i === step.left || i === step.right)) return 'border-blue-400 bg-blue-50 text-blue-900';
    return 'border-[var(--hairline)] bg-canvas-parchment text-[var(--ink-muted-80)]';
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div>
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            nums = [4, 5, 6, 7, 0, 1, 2] (rotated sorted array)
          </span>
          <div className="mt-3 flex flex-wrap items-start gap-2">
            {NUMS.map((v, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <div
                  className={`flex items-center justify-center w-12 h-12 rounded-md border font-mono text-base font-bold transition-all ${boxClass(i)}`}
                >
                  {v}
                </div>
                <span className="text-[10px] font-mono text-[var(--ink-muted-48)]">[{i}]</span>
                <span className="text-[10px] font-mono font-bold text-[var(--primary)] min-h-[14px]">
                  {labelFor(i)}
                </span>
              </div>
            ))}
          </div>
          {answer !== null && (
            <div className="mt-2 font-mono text-sm font-bold text-green-800">
              Minimum = {answer}
            </div>
          )}
        </div>

        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">One comparison decides the half.</p>
            <p className="mt-1 text-xs">
              In a rotated sorted array, nums[mid] &gt; nums[right] means the drop (and the minimum) is to the
              right of mid. Otherwise the minimum is at mid or to its left. Each step halves the search —
              O(log N) time, O(1) space.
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
