'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowRightLeft } from 'lucide-react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

type Op =
  | { kind: 'push'; value: number }
  | { kind: 'pop' }
  | { kind: 'top' }
  | { kind: 'getMin' };

const OPS: Op[] = [
  { kind: 'push', value: -2 },
  { kind: 'push', value: 0 },
  { kind: 'push', value: -3 },
  { kind: 'getMin' },
  { kind: 'pop' },
  { kind: 'top' },
  { kind: 'getMin' },
];

type Speed = 0.5 | 1 | 2;

export default function MinStackAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [values, setValues] = useState<number[]>([]);
  const [mins, setMins] = useState<number[]>([]);
  const [result, setResult] = useState('');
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
    setInfo('');
    setValues([]);
    setMins([]);
    setResult('');
    setShowInsight(false);

    const tl = gsap.timeline({ onComplete: () => setIsPlaying(false) });
    tl.timeScale(speed);
    timelineRef.current = tl;

    let stack: number[] = [];
    let minStack: number[] = [];
    let lastResult = '';

    OPS.forEach((op) => {
      if (op.kind === 'push') {
        stack = [...stack, op.value];
        if (minStack.length === 0 || op.value <= minStack[minStack.length - 1]) {
          minStack = [...minStack, op.value];
        }
        const snapVals = [...stack];
        const snapMins = [...minStack];
        const snapResult = lastResult;
        tl.call(() => {
          setValues(snapVals);
          setMins(snapMins);
          setResult(snapResult);
          setInfo(
            `push(${op.value}) → value stack gets ${op.value}` +
              (snapMins[snapMins.length - 1] === op.value
                ? `; it is also the new minimum, so min stack gets ${op.value} too.`
                : `; minimum is still ${snapMins[snapMins.length - 1]}, min stack unchanged.`)
          );
        });
        tl.to({}, { duration: 0.6 });
      } else if (op.kind === 'getMin') {
        lastResult = `getMin() = ${minStack[minStack.length - 1]}`;
        const snapVals = [...stack];
        const snapMins = [...minStack];
        const snapResult = lastResult;
        tl.call(() => {
          setValues(snapVals);
          setMins(snapMins);
          setResult(snapResult);
          setInfo(`${snapResult} — read the top of the min stack in O(1). No scanning needed.`);
        });
        tl.to({}, { duration: 0.6 });
      } else if (op.kind === 'pop') {
        const popped = stack[stack.length - 1];
        stack = stack.slice(0, -1);
        if (minStack.length > 0 && minStack[minStack.length - 1] === popped) {
          minStack = minStack.slice(0, -1);
        }
        const snapVals = [...stack];
        const snapMins = [...minStack];
        tl.call(() => {
          setValues(snapVals);
          setMins(snapMins);
          setResult('');
          setInfo(
            `pop() removes ${popped}` +
              (popped <= (snapMins[snapMins.length - 1] ?? Infinity)
                ? ' and pops the min stack too, because it was tracking that minimum.'
                : ' and leaves the min stack alone.')
          );
        });
        tl.to({}, { duration: 0.6 });
      } else {
        const topVal = stack[stack.length - 1];
        lastResult = `top() = ${topVal}`;
        const snapVals = [...stack];
        const snapMins = [...minStack];
        const snapResult = lastResult;
        tl.call(() => {
          setValues(snapVals);
          setMins(snapMins);
          setResult(snapResult);
          setInfo(`${snapResult} — the newest value on the value stack.`);
        });
        tl.to({}, { duration: 0.6 });
      }
    });

    tl.to({}, { duration: 0.3 });
    tl.call(() => {
      setShowInsight(true);
      setInfo('Every operation is O(1): the min stack always has the current minimum on top.');
    });
  }, [isPlaying, speed]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setValues([]);
    setMins([]);
    setResult('');
    setShowInsight(false);
  }, []);

  const changeSpeed = useCallback((newSpeed: Speed) => {
    setSpeed(newSpeed);
    if (timelineRef.current) timelineRef.current.timeScale(newSpeed);
  }, []);

  const renderStack = (items: number[], label: string, accent: 'amber' | 'green') => {
    const boxColor =
      accent === 'amber'
        ? 'border-amber-400 bg-amber-50 text-amber-900'
        : 'border-green-500 bg-green-100 text-green-900';
    return (
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
          {label}
        </span>
        <div className="flex flex-col-reverse gap-1 min-h-[160px] w-16 p-1.5 rounded-md border border-dashed border-[var(--hairline)] bg-canvas-parchment items-center">
          {items.length === 0 && <span className="text-[10px] text-[var(--ink-muted-48)] py-1">empty</span>}
          {items.map((v, i) => (
            <div
              key={`${v}-${i}`}
              className={`flex items-center justify-center w-12 h-10 rounded-md border font-mono text-sm font-bold ${boxColor}`}
            >
              {v}
            </div>
          ))}
        </div>
        <span className="text-[10px] font-mono text-[var(--ink-muted-48)] text-center">top ↑</span>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div className="flex items-start justify-center gap-8">
          {renderStack(values, 'value stack', 'amber')}
          <div className="flex flex-col items-center gap-2 pt-10">
            <ArrowRightLeft size={30} className="text-[var(--primary)]" aria-hidden="true" />
            <span className="text-[10px] font-mono text-[var(--ink-muted-48)] max-w-[90px] text-center">
              min stack mirrors the minimum
            </span>
          </div>
          {renderStack(mins, 'min stack', 'green')}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            Last answer
          </span>
          <div className="flex items-center gap-1.5 min-h-[28px]">
            {result ? (
              <span className="font-mono text-sm font-bold text-blue-800">{result}</span>
            ) : (
              <span className="text-xs text-[var(--ink-muted-48)]">no query yet</span>
            )}
          </div>
        </div>

        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Two stacks, every operation O(1).</p>
            <p className="mt-1 text-xs">
              Push onto the min stack only when the new value is &lt;= the current minimum (duplicates included).
              Pop both stacks together when the popped value was that minimum. Then getMin() is just a peek.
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
