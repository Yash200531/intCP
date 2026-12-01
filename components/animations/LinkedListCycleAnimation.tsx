'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

// 3 → 2 → 0 → -4, tail connects back to index 1 (node 2)
const NODES = [3, 2, 0, -4];
const CYCLE_ENTRY = 1;
const NEXT: number[] = [1, 2, 3, CYCLE_ENTRY]; // within-cycle navigation

type Speed = 0.5 | 1 | 2;

export default function LinkedListCycleAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [slowIdx, setSlowIdx] = useState(0);
  const [fastIdx, setFastIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [met, setMet] = useState(false);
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
    setSlowIdx(0);
    setFastIdx(0);
    setStep(0);
    setMet(false);
    setShowInsight(false);

    const tl = gsap.timeline({
      onComplete: () => setIsPlaying(false),
    });
    tl.timeScale(speed);
    timelineRef.current = tl;

    let slow = 0;
    let fast = 0;
    let move = 0;

    const chase = (maxMoves: number) => {
      for (let m = 0; m < maxMoves; m++) {
        const curSlow = slow;
        const curFast = fast;
        tl.call(() => {
          setStep(move + 1);
          setInfo(`Move ${move + 1}: slow at node ${NODES[curSlow]}, fast at node ${NODES[curFast]}`);
        });
        tl.to(nodeRefs.current[slow]!, { duration: 0.2, scale: 1.08 });
        tl.to(nodeRefs.current[slow]!, { duration: 0.15, scale: 1 });

        slow = NEXT[slow];
        fast = NEXT[NEXT[fast]];
        move++;

        const newSlow = slow;
        const newFast = fast;
        tl.call(() => {
          setSlowIdx(newSlow);
          setFastIdx(newFast);
          if (newSlow === newFast) {
            setMet(true);
            setInfo(`Move ${move}: slow == fast at node ${NODES[newSlow]} — they met! Cycle detected.`);
          } else {
            setInfo(`Move ${move}: slow at node ${NODES[newSlow]} (1 step), fast at node ${NODES[newFast]} (2 steps) — gap shrinking`);
          }
        });
        tl.to({}, { duration: 0.5 });

        if (slow === fast) break;
      }
    };

    // Simulate: slow/fast will meet at node -4 (index 3) after 3 moves
    chase(4);

    tl.to({}, { duration: 0.3 });
    tl.call(() => {
      setShowInsight(true);
      setInfo('Fast gains exactly 1 position per move inside the loop — it can never skip over slow.');
    });
  }, [isPlaying, speed]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setSlowIdx(0);
    setFastIdx(0);
    setStep(0);
    setMet(false);
    setShowInsight(false);
    nodeRefs.current.forEach((node) => {
      if (node) gsap.set(node, { clearProps: 'all' });
    });
  }, []);

  const changeSpeed = useCallback((newSpeed: Speed) => {
    setSpeed(newSpeed);
    if (timelineRef.current) timelineRef.current.timeScale(newSpeed);
  }, []);

  const nodeClass = (i: number) => {
    const base =
      'flex items-center justify-center w-14 h-14 rounded-md border font-mono text-sm font-semibold transition-colors';
    if (met && slowIdx === i) return `${base} border-green-600 bg-green-200 text-green-900`;
    if (slowIdx === i && fastIdx === i) return `${base} border-purple-500 bg-purple-100 text-purple-800`;
    if (fastIdx === i) return `${base} border-red-400 bg-red-50 text-red-700`;
    if (slowIdx === i) return `${base} border-blue-500 bg-blue-50 text-blue-800`;
    return `${base} border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)]`;
  };

  const pointerLabel = (i: number) => {
    const labels: string[] = [];
    if (slowIdx === i) labels.push('🐢 slow');
    if (fastIdx === i) labels.push('🐇 fast');
    return labels.join(' + ');
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        {/* Node row */}
        <div className="flex items-end gap-1 flex-wrap">
          {NODES.map((val, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <span className={`text-[10px] font-mono font-bold text-blue-600 min-h-[14px] ${slowIdx === i || fastIdx === i ? 'opacity-100' : 'opacity-0'}`}>
                {pointerLabel(i)}
              </span>
              <div
                ref={(el) => { nodeRefs.current[i] = el; }}
                className={nodeClass(i)}
              >
                {val}
              </div>
              <span className="text-[10px] font-mono text-[var(--ink-muted-48)]">
                {i === NODES.length - 1 ? '→ idx 1 ↩' : `→ ${i + 1}`}
              </span>
            </div>
          ))}
        </div>

        <p className="text-xs text-[var(--ink-muted-48)]">
          List: 3 → 2 → 0 → -4, and -4&apos;s next points back to node 2 (cycle entry). The red 🐇 moves 2 steps, the blue 🐢 moves 1.
        </p>

        <div className="flex gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Moves Made</span>
            <span className="font-mono text-lg font-bold text-[var(--ink)]">{step}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Detected</span>
            <span className={`font-mono text-lg font-bold ${met ? 'text-green-700' : 'text-[var(--ink-muted-48)]'}`}>
              {met ? 'YES — cycle!' : 'not yet'}
            </span>
          </div>
        </div>

        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">The racetrack argument.</p>
            <p className="mt-1 text-xs">
              Inside a cycle, fast gains one node per move on slow. A gap of k becomes k−1, k−2, …, 0 —
              a countdown, so they must collide. O(N) time, O(1) space: no hash set needed.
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
