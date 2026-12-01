'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const NODES = [1, 2, 3, 4, 5];

type Speed = 0.5 | 1 | 2;

interface NodeState {
  flipped: boolean;
  current: boolean;
  prev: boolean;
}

export default function ReverseLinkedListAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [currIdx, setCurrIdx] = useState<number | null>(null);
  const [flippedCount, setFlippedCount] = useState(0);
  const [showInsight, setShowInsight] = useState(false);
  const [nodeStates, setNodeStates] = useState<NodeState[]>(
    NODES.map(() => ({ flipped: false, current: false, prev: false }))
  );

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

  const setNodeState = useCallback((index: number, patch: Partial<NodeState>) => {
    setNodeStates((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  }, []);

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true);
    setInfo('');
    setPrevIdx(null);
    setCurrIdx(null);
    setFlippedCount(0);
    setShowInsight(false);
    setNodeStates(NODES.map(() => ({ flipped: false, current: false, prev: false })));

    const tl = gsap.timeline({
      onComplete: () => {
        setIsPlaying(false);
        setInfo('Reversed: 5 → 4 → 3 → 2 → 1. prev now points at the new head.');
      },
    });
    tl.timeScale(speed);
    timelineRef.current = tl;

    NODES.forEach((_, i) => {
      tl.call(() => {
        setCurrIdx(i);
        setPrevIdx(i - 1);
        setNodeState(i, { current: true });
        if (i - 1 >= 0) setNodeState(i - 1, { current: false, prev: true });
        setInfo(`curr = node ${NODES[i]} · nextTemp = node ${NODES[i + 1] ?? 'null'} — saving the tail before cutting`);
      });

      // pop on the current node
      tl.fromTo(
        nodeRefs.current[i]!,
        { y: 0 },
        { duration: 0.2, y: -6, ease: 'power2.out' }
      );
      tl.to(nodeRefs.current[i]!, { duration: 0.2, y: 0, ease: 'power2.in' });

      tl.call(() => {
        setNodeState(i, { flipped: true, current: false });
        setFlippedCount(i + 1);
        setInfo(`node ${NODES[i]}.next now points backward at ${i === 0 ? 'null' : `node ${NODES[i - 1]}`} — arrow flipped`);
      });

      tl.to(nodeRefs.current[i]!, { duration: 0.25, scale: 1.12, ease: 'power2.out' });
      tl.to(nodeRefs.current[i]!, { duration: 0.2, scale: 1 });

      tl.to({}, { duration: 0.45 });
    });

    tl.to({}, { duration: 0.3 });
    tl.call(() => {
      setCurrIdx(null);
      setShowInsight(true);
    });
  }, [isPlaying, speed, setNodeState]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setPrevIdx(null);
    setCurrIdx(null);
    setFlippedCount(0);
    setShowInsight(false);
    setNodeStates(NODES.map(() => ({ flipped: false, current: false, prev: false })));
    nodeRefs.current.forEach((node) => {
      if (node) gsap.set(node, { clearProps: 'all' });
    });
  }, []);

  const changeSpeed = useCallback((newSpeed: Speed) => {
    setSpeed(newSpeed);
    if (timelineRef.current) timelineRef.current.timeScale(newSpeed);
  }, []);

  const nodeClass = (state: NodeState) => {
    const base =
      'flex items-center justify-center w-14 h-14 rounded-md border font-mono text-sm font-semibold transition-colors';
    if (state.current) return `${base} border-[var(--primary)] bg-orange-100 text-[var(--primary)] scale-105`;
    if (state.flipped) return `${base} border-green-500 bg-green-100 text-green-800`;
    if (state.prev) return `${base} border-amber-500 bg-amber-100 text-amber-800`;
    return `${base} border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)]`;
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        {/* Pointer labels */}
        <div className="flex items-center gap-2">
          {NODES.map((_, i) => (
            <div key={i} className="w-14 text-center">
              <span
                className={`text-[10px] font-mono font-bold transition-opacity ${
                  prevIdx === i ? 'text-amber-600 opacity-100' : 'opacity-0'
                }`}
              >
                prev
              </span>
            </div>
          ))}
        </div>

        {/* Node row with direction arrows */}
        <div className="flex items-center gap-1">
          {NODES.map((val, i) => (
            <div key={i} className="flex items-center">
              <div
                ref={(el) => { nodeRefs.current[i] = el; }}
                className={nodeClass(nodeStates[i])}
              >
                {val}
              </div>
              <span className="mx-1 font-mono text-lg text-[var(--ink-muted-48)] select-none">
                {nodeStates[i].flipped ? '←' : '→'}
              </span>
            </div>
          ))}
          <span className="ml-1 font-mono text-xs text-[var(--ink-muted-48)]">null</span>
        </div>

        <div className="flex items-center gap-2">
          {NODES.map((_, i) => (
            <div key={i} className="w-14 text-center">
              <span
                className={`text-[10px] font-mono font-bold transition-opacity ${
                  currIdx === i ? 'text-[var(--primary)] opacity-100' : 'opacity-0'
                }`}
              >
                curr
              </span>
            </div>
          ))}
        </div>

        {/* Counters */}
        <div className="flex gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Arrows Flipped</span>
            <span className="font-mono text-lg font-bold text-[var(--ink)]">{flippedCount} / {NODES.length}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Space</span>
            <span className="font-mono text-lg font-bold text-green-700">O(1)</span>
          </div>
        </div>

        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Save before you cut.</p>
            <p className="mt-1 text-xs">
              nextTemp holds the forward tail while each arrow flips. The invariant: everything behind
              prev is reversed, everything from curr on is untouched. O(N) time, O(1) space.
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
