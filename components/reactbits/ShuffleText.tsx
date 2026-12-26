'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import styles from './ShuffleText.module.css';

/**
 * ShuffleText - own-code hover scramble for a heading, after the
 * general feel of glyphs shuffling through random letters and
 * settling back into the real word (no reference code reused).
 *
 * - On hover, tap or focus each glyph cycles through random
 *   uppercase letters, dropping down into place with a slight
 *   blur that sharpens, in the accent colour while unsettled.
 *   Per-glyph random delays (up to 450ms) stagger the start;
 *   each glyph settles over ~900ms with an expo-out ease.
 *   All scramble maths runs inside the animation-frame callback;
 *   render only paints the frame it is given.
 * - At rest the heading is plain and readable. Screen readers
 *   always get the real text once; the scrambling visuals are
 *   aria-hidden.
 * - Reduced motion: plain text, no scramble ever.
 */

interface ShuffleTextProps {
  text: string;
  className?: string;
}

interface GlyphFrame {
  char: string;
  settled: boolean;
  progress: number;
}

const CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DURATION_MS = 900;
const MAX_DELAY_MS = 450;

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
function subscribeReduced(callback: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}
function getReducedSnapshot() {
  return window.matchMedia(REDUCED_QUERY).matches;
}
function getReducedServerSnapshot() {
  return false;
}

function expoOut(progress: number) {
  return progress >= 1 ? 1 : 1 - Math.pow(2, -10 * progress);
}

export default function ShuffleText({ text, className }: ShuffleTextProps) {
  const reduced = useSyncExternalStore(
    subscribeReduced,
    getReducedSnapshot,
    getReducedServerSnapshot,
  );
  const [frames, setFrames] = useState<GlyphFrame[] | null>(null);
  const runningRef = useRef(false);
  const rafRef = useRef(0);

  useEffect(
    () => () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  const trigger = () => {
    if (reduced || runningRef.current) return;
    runningRef.current = true;
    const chars = text.split('');
    const delays = chars.map(() => Math.random() * MAX_DELAY_MS);
    const start = performance.now();
    const step = (now: number) => {
      const elapsedAll = now - start;
      const next: GlyphFrame[] = chars.map((char, index) => {
        if (char === ' ') return { char: ' ', settled: true, progress: 1 };
        const elapsed = elapsedAll - delays[index];
        if (elapsed <= 0) return { char, settled: true, progress: 1 };
        const progress = Math.min(1, elapsed / DURATION_MS);
        if (progress >= 1) return { char, settled: true, progress: 1 };
        return {
          char: CHARSET[Math.floor(Math.random() * CHARSET.length)],
          settled: false,
          progress: expoOut(progress),
        };
      });
      setFrames(next);
      if (elapsedAll < MAX_DELAY_MS + DURATION_MS + 60) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        runningRef.current = false;
        setFrames(null);
      }
    };
    rafRef.current = window.requestAnimationFrame(step);
  };

  if (reduced) {
    return <span className={className}>{text}</span>;
  }

  const chars = text.split('').map((char, index) => {
    const frame = frames?.[index];
    if (!frame || frame.settled) {
      return (
        <span key={index} className={styles.char}>
          {char === ' ' ? ' ' : char}
        </span>
      );
    }
    const remaining = 1 - frame.progress;
    return (
      <span
        key={index}
        className={`${styles.char} ${styles.charScrambling}`}
        style={{
          transform: `translateY(${(-remaining * 0.3).toFixed(3)}em)`,
          filter: `blur(${(remaining * 3).toFixed(2)}px)`,
          opacity: 0.35 + frame.progress * 0.65,
        }}
      >
        {frame.char}
      </span>
    );
  });

  return (
    <span className={className} onPointerEnter={trigger} onPointerDown={trigger} onFocus={trigger}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className={styles.visual}>
        {chars}
      </span>
    </span>
  );
}
