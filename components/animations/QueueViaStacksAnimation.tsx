'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowRightLeft } from 'lucide-react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

type Op = { kind: 'push'; value: number } | { kind: 'pop' };

const OPS: Op[] = [
  { kind: 'push', value: 1 },
  { kind: 'push', value: 2 },
  { kind: 'push', value: 3 },
  { kind: 'pop' },
  { kind: 'push', value: 4 },
  { kind: 'pop' },
  { kind: 'pop' },
];

type Speed = 0.5 | 1 | 2;

export default function QueueViaStacksAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [inStack, setInStack] = useState<number[]>([]);
  const [outStack, setOutStack] = useState<number[]>([]);
  const [output, setOutput] = useState<number[]>([]);
  const [pouring, setPouring] = useState(false);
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
    setInStack([]);
    setOutStack([]);
    setOutput([]);
    setPouring(false);
    setShowInsight(false);

    const tl = gsap.timeline({
      onComplete: () => setIsPlaying(false),
    });
    tl.timeScale(speed);
    timelineRef.current = tl;

    let inS: number[] = [];
    let outS: number[] = [];
    const produced: number[] = [];

    OPS.forEach((op, opIdx) => {
      if (op.kind === 'push') {
        inS = [...inS, op.value];
        const snap = [...inS];
        const snapOut = [...outS];
        tl.call(() => {
          setInStack(snap);
          setOutStack(snapOut);
          setInfo(`push(${op.value}) → inStack gets ${op.value} on top. O(1).`);
        });
        tl.to({}, { duration: 0.5 });
      } else {
        const snapInBefore = [...inS];
        if (outS.length === 0) {
          tl.call(() => {
            setPouring(true);
            setInfo(`pop() → outStack is empty: pour! Reverse inStack into outStack (each element moves at most once).`);
          });
          tl.to({}, { duration: 0.4 });

          // Pour one element at a time for visual drama
          for (let j = 0; j < snapInBefore.length; j++) {
            inS = inS.slice(0, -1);
            outS = [...outS, snapInBefore[snapInBefore.length - 1 - j]];
            const snapIn = [...inS];
            const snapOut = [...outS];
            tl.call(() => {
              setInStack(snapIn);
              setOutStack(snapOut);
            });
            tl.to({}, { duration: 0.35 });
          }
          tl.call(() => setPouring(false));
        }

        const front = outS.pop()!;
        produced.push(front);
        const snapIn = [...inS];
        const snapOut = [...outS];
        const snapProduced = [...produced];
        tl.call(() => {
          setInStack(snapIn);
          setOutStack(snapOut);
          setOutput(snapProduced);
          setInfo(`pop() → front of queue is ${front}. Returned FIFO order: [${produced.join(', ')}]`);
        });
        tl.to({}, { duration: 0.5 });
      }
    });

    const snapProduced = [...produced];
    tl.to({}, { duration: 0.3 });
    tl.call(() => {
      setShowInsight(true);
      setInfo(`Output order: ${snapProduced.join(', ')} — first in, first out, built only from LIFO stacks.`);
    });
  }, [isPlaying, speed]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setInStack([]);
    setOutStack([]);
    setOutput([]);
    setPouring(false);
    setShowInsight(false);
  }, []);

  const changeSpeed = useCallback((newSpeed: Speed) => {
    setSpeed(newSpeed);
    if (timelineRef.current) timelineRef.current.timeScale(newSpeed);
  }, []);

  const renderStack = (items: number[], label: string, accent: 'amber' | 'green', highlight: boolean) => {
    const boxColor =
      accent === 'amber'
        ? 'border-amber-400 bg-amber-50 text-amber-900'
        : 'border-green-500 bg-green-100 text-green-900';
    return (
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
          {label} {highlight && <span className="text-[var(--primary)] normal-case">(pouring…)</span>}
        </span>
        <div
          className={`flex flex-col-reverse gap-1 min-h-[160px] w-16 p-1.5 rounded-md border border-dashed ${
            highlight ? 'border-[var(--primary)]' : 'border-[var(--hairline)]'
          } bg-canvas-parchment items-center transition-colors`}
        >
          {items.length === 0 && <span className="text-[10px] text-[var(--ink-muted-48)] py-1">empty</span>}
          {items.map((v, i) => (
            <div
              key={`${v}-${i}`}
              className={`flex items-center justify-center w-12 h-10 rounded-md border font-mono text-sm font-bold transition-all ${boxColor}`}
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
          {renderStack(inStack, 'inStack (push here)', 'amber', pouring)}
          <div className="flex flex-col items-center gap-2 pt-10">
            <ArrowRightLeft size={30} className="text-[var(--primary)]" aria-hidden="true" />
            <span className="text-[10px] font-mono text-[var(--ink-muted-48)] max-w-[90px] text-center">
              in → out only (reversal)
            </span>
          </div>
          {renderStack(outStack, 'outStack (pop here)', 'green', pouring)}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">
            Queue Output (FIFO)
          </span>
          <div className="flex items-center gap-1.5 min-h-[44px]">
            {output.length === 0 && <span className="text-xs text-[var(--ink-muted-48)]">nothing popped yet</span>}
            {output.map((v, i) => (
              <div
                key={i}
                className="flex items-center justify-center w-10 h-10 rounded-md border border-blue-400 bg-blue-50 font-mono text-sm font-bold text-blue-800"
              >
                {v}
              </div>
            ))}
          </div>
        </div>

        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Two reversals cancel.</p>
            <p className="mt-1 text-xs">
              A stack reverses order; two stacks reverse it twice, restoring FIFO. The pour only happens when
              outStack runs dry, so each element transfers at most once — pop is amortised O(1).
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
