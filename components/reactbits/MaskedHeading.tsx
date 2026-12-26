'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import styles from './MaskedHeading.module.css';

/**
 * MaskedHeading — own-code take on the "media showing through the
 * letterforms, revealed word by word" heading effect, blended into
 * the intCP theme instead of using a stock photo:
 *
 * - Fill: the letters are clipped to an own-code mesh of layered
 *   radial/linear gradients built from intCP tokens (terracotta
 *   --primary, --ink, amber highlights), so the masked colour is
 *   always on-theme in light and dark, with no external media.
 *   The "CP" brand run gets a hotter terracotta mesh; the rest
 *   reads mostly as ink with terracotta glints, like intCP
 *   wordmarks elsewhere.
 * - Reveal "rise": each word rises into place over 1.1s with a
 *   0.09s stagger, clipped by its own wrapper so nothing sweeps
 *   across neighbouring lines.
 * - Spotlight: a second, fully saturated copy of the same text is
 *   masked to a soft 200px pool of light that eases after the
 *   pointer; the base copy sits dimmed/desaturated underneath.
 *   With no pointer over the heading the pool wanders slowly.
 * - Drift / hover zoom: the mesh slowly drifts (10px amplitude)
 *   and eases ~6% closer (background-size) while hovered.
 * - Reduced motion: no rise, no drift, no spotlight/wander and
 *   no mask at all — the plain solid heading, exactly as it would
 *   render without the effect.
 */

export interface MaskedHeadingSegment {
  text: string;
  /** 'brand' gets the terracotta mesh; default gets the ink mesh. */
  tone?: 'ink' | 'brand';
}

interface MaskedHeadingProps {
  segments: MaskedHeadingSegment[];
  /** Accessible heading text (the layered visual copies are decorative). */
  ariaLabel: string;
  className?: string;
}

type Tone = 'ink' | 'brand';
interface Run {
  text: string;
  tone: Tone;
}
type Word = Run[];

/** Group segments into words, preserving run tones within a word
 *  (e.g. "int" ink + "CP" brand stay one rising word, no space). */
function buildWords(segments: MaskedHeadingSegment[]): Word[] {
  const words: Word[] = [];
  let current: Word = [];
  const flush = () => {
    if (current.length > 0) words.push(current);
    current = [];
  };
  for (const segment of segments) {
    const tone = segment.tone ?? 'ink';
    for (const char of segment.text) {
      if (char === ' ') {
        flush();
      } else {
        const last = current[current.length - 1];
        if (last && last.tone === tone) last.text += char;
        else current.push({ text: char, tone });
      }
    }
  }
  flush();
  return words;
}

export default function MaskedHeading({ segments, ariaLabel, className = '' }: MaskedHeadingProps) {
  const words = useMemo(() => buildWords(segments), [segments]);
  const rootRef = useRef<HTMLSpanElement>(null);
  const pointerActiveRef = useRef(false);
  const [armed, setArmed] = useState(false);

  // Arm the spotlight layer (and its idle wander) after mount.
  // Reduced-motion visitors never arm: they keep the plain heading.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    let cancelled = false;

    const arm = window.requestAnimationFrame(() => {
      if (!cancelled) setArmed(true);
    });

    const wander = (t: number) => {
      if (cancelled) return;
      if (!pointerActiveRef.current) {
        const rect = root.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const x = rect.width * (0.5 + 0.34 * Math.sin(t * 0.00042));
          const y = rect.height * (0.5 + 0.3 * Math.sin(t * 0.00031 + 1.3));
          root.style.setProperty('--mx', `${x.toFixed(1)}px`);
          root.style.setProperty('--my', `${y.toFixed(1)}px`);
        }
      }
      raf = window.requestAnimationFrame(wander);
    };
    raf = window.requestAnimationFrame(wander);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(arm);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const onPointerMove = (event: React.PointerEvent<HTMLSpanElement>) => {
    const root = rootRef.current;
    if (!root) return;
    pointerActiveRef.current = true;
    const rect = root.getBoundingClientRect();
    root.style.setProperty('--mx', `${(event.clientX - rect.left).toFixed(1)}px`);
    root.style.setProperty('--my', `${(event.clientY - rect.top).toFixed(1)}px`);
  };

  const onPointerLeave = () => {
    pointerActiveRef.current = false;
  };

  const renderWords = () =>
    words.map((word, i) => (
      <span key={i} className={styles.wordSpacer}>
        <span className={styles.wordWrap}>
          <span className={styles.wordRise} style={{ animationDelay: `${i * 0.09}s` }}>
            {word.map((run, j) => (
              <span
                key={j}
                className={`${styles.maskedRun} ${run.tone === 'brand' ? styles.toneBrand : ''}`}
              >
                {run.text}
              </span>
            ))}
          </span>
        </span>
        {i < words.length - 1 ? ' ' : null}
      </span>
    ));

  return (
    <span
      ref={rootRef}
      className={`${styles.maskedHeading} ${armed ? styles.isArmed : ''} ${className}`}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <span className="sr-only">{ariaLabel}</span>
      <span aria-hidden="true" className={`${styles.maskedText} ${styles.baseText}`}>
        {renderWords()}
      </span>
      <span aria-hidden="true" className={`${styles.maskedText} ${styles.spotlightText}`}>
        {renderWords()}
      </span>
    </span>
  );
}
