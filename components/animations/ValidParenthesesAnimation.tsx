'use client';

import { useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { AnimationComponentProps } from '@/lib/animationMap';

gsap.registerPlugin(useGSAP);

const INPUT = '([{}])';
const OPENERS = new Set(['(', '[', '{']);
const MATCH: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

type Speed = 0.5 | 1 | 2;

export default function ValidParenthesesAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const charRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [info, setInfo] = useState('');
  const [stack, setStack] = useState<string[]>([]);
  const [currIdx, setCurrIdx] = useState<number | null>(null);
  const [poppedMatch, setPoppedMatch] = useState(false);
  const [result, setResult] = useState<'valid' | 'invalid' | null>(null);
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
    setStack([]);
    setCurrIdx(null);
    setPoppedMatch(false);
    setResult(null);
    setShowInsight(false);

    const tl = gsap.timeline({
      onComplete: () => setIsPlaying(false),
    });
    tl.timeScale(speed);
    timelineRef.current = tl;

    const workingStack: string[] = [];
    let failed = false;

    INPUT.split('').forEach((c, i) => {
      tl.call(() => {
        setCurrIdx(i);
        setPoppedMatch(false);
        setInfo(`i=${i}: '${c}'`);
      });
      tl.to(charRefs.current[i]!, { duration: 0.2, scale: 1.15, ease: 'power2.out' });
      tl.to(charRefs.current[i]!, { duration: 0.15, scale: 1 });

      if (OPENERS.has(c)) {
        workingStack.push(c);
        const snapshot = [...workingStack];
        tl.call(() => {
          setStack(snapshot);
          setInfo(`'${c}' is an opener → push. Stack: ${snapshot.join(' ')}`);
        });
      } else {
        const open = workingStack.pop();
        const snapshot = [...workingStack];
        const matches = open !== undefined && open === MATCH[c];
        if (!matches) failed = true;
        const msg =
          open === undefined
            ? `'${c}' is a closer but the stack is empty → nothing to close. Invalid!`
            : `'${c}' closes → pop '${open}'. ${matches ? 'Match! ' : 'Mismatch! '}${matches ? '' : 'Invalid!'}`;
        tl.call(() => {
          setStack(snapshot);
          setPoppedMatch(matches);
          setInfo(msg);
        });
      }

      tl.to({}, { duration: 0.5 });
    });

    const finalResult: 'valid' | 'invalid' = failed || workingStack.length > 0 ? 'invalid' : 'valid';
    tl.to({}, { duration: 0.3 });
    tl.call(() => {
      setCurrIdx(null);
      setResult(finalResult);
      setInfo(
        finalResult === 'valid'
          ? `Stack is empty and every closer matched → ${INPUT} is valid.`
          : `Invalid string.`
      );
    });
    tl.call(() => setShowInsight(true));
  }, [isPlaying, speed]);

  const reset = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    setIsPlaying(false);
    setInfo('');
    setStack([]);
    setCurrIdx(null);
    setPoppedMatch(false);
    setResult(null);
    setShowInsight(false);
    charRefs.current.forEach((c) => {
      if (c) gsap.set(c, { clearProps: 'all' });
    });
  }, []);

  const changeSpeed = useCallback((newSpeed: Speed) => {
    setSpeed(newSpeed);
    if (timelineRef.current) timelineRef.current.timeScale(newSpeed);
  }, []);

  const charClass = (i: number, c: string) => {
    const base =
      'flex items-center justify-center w-10 h-12 rounded-md border font-mono text-base font-bold transition-colors';
    if (i === currIdx) return `${base} border-[var(--primary)] bg-orange-100 text-[var(--primary)]`;
    if (OPENERS.has(c)) return `${base} border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)]`;
    return `${base} border-[var(--hairline)] bg-canvas-parchment text-[var(--ink)]`;
  };

  const stackClass = (idx: number) => {
    const base =
      'flex items-center justify-center w-10 h-10 rounded-md border font-mono text-base font-bold transition-all';
    if (idx === stack.length - 1 && poppedMatch) return `${base} border-green-600 bg-green-200 text-green-900`;
    return `${base} border-blue-400 bg-blue-50 text-blue-800`;
  };

  return (
    <div ref={containerRef} className="gsap-animation-container">
      <div className="p-6 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Input</span>
          <div className="flex items-center gap-1.5">
            {INPUT.split('').map((c, i) => (
              <div
                key={i}
                ref={(el) => { charRefs.current[i] = el; }}
                className={charClass(i, c)}
              >
                {c}
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-10">
          {/* Stack column */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Stack (LIFO)</span>
            <div className="flex flex-col-reverse gap-1 min-h-[132px] w-12 p-1.5 rounded-md border border-dashed border-[var(--hairline)] bg-canvas-parchment items-center">
              {stack.length === 0 && (
                <span className="text-[10px] text-[var(--ink-muted-48)] py-1">empty</span>
              )}
              {stack.map((c, idx) => (
                <div key={idx} className={stackClass(idx)}>
                  {c}
                </div>
              ))}
            </div>
          </div>

          {/* Status */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Stack Depth</span>
              <span className="font-mono text-lg font-bold text-[var(--ink)]">{stack.length}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink-muted-80)] uppercase tracking-wide">Verdict</span>
              <span
                className={`font-mono text-sm font-bold ${
                  result === 'valid' ? 'text-green-700' : result === 'invalid' ? 'text-red-600' : 'text-[var(--ink-muted-48)]'
                }`}
              >
                {result === 'valid' ? 'VALID ✓' : result === 'invalid' ? 'INVALID ✗' : 'scanning…'}
              </span>
            </div>
          </div>
        </div>

        <div className="font-mono text-xs text-[var(--ink-muted-80)] min-h-[18px]">{info}</div>

        {showInsight && (
          <div className="mt-2 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
            <p className="font-semibold">Nesting is LIFO.</p>
            <p className="mt-1 text-xs">
              The newest opener must close first — exactly stack behavior. Three ways to fail: popping an
              empty stack, a type mismatch, or leftovers at the end. O(N) time, O(N) worst-case space.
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
