'use client';

/* Homepage hero (own code, reference-style composition).
   Full-bleed dark hero: a small "intCP" prefix line with a blinking
   caret, one giant vivid-orange word that melts through
   visualise. -> optimise. -> explore. -> grow., a short grey subtext,
   the server-rendered action row passed in as children
   (Explore / Community / Search), and a synced four-column bottom
   row whose active column always matches the giant word on screen.
   The longest word is an invisible sizer so the line never jumps.
   Screen readers get the full phrase once; the animated copies are
   aria-hidden. Under prefers-reduced-motion all four words render
   statically with no cycling and no active column, and the cycle
   pauses while the hero is off-screen or the tab is hidden. */

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import styles from './MeltingWord.module.css';

const WORDS = ['visualise', 'optimise', 'explore', 'grow'] as const;
const SIZER_WORD = 'visualise';

const COLUMNS: Record<string, string> = {
  visualise: 'Watch pointers, windows and data move before reading a line.',
  optimise: 'Trade brute force for a tighter idea, step by step.',
  explore: 'Try a second approach and see exactly where it breaks.',
  grow: 'Carry the pattern into the next unfamiliar problem.',
};

export default function MeltingWord({ children }: { children?: ReactNode }) {
  const reduceMotion = useReducedMotion() === true;
  const [index, setIndex] = useState(0);
  const blockRef = useRef<HTMLDivElement | null>(null);
  const visibleRef = useRef(true);

  useEffect(() => {
    const node = blockRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const id = setInterval(() => {
      if (!visibleRef.current || document.hidden) return;
      setIndex((i) => (i + 1) % WORDS.length);
    }, 2800);
    return () => clearInterval(id);
  }, [reduceMotion]);

  const activeIndex = reduceMotion ? -1 : index;

  return (
    <div ref={blockRef} data-hero-melting="true" data-hero-reference="true" className={styles.heroBlock}>
      <span className="sr-only">intCP: visualise, optimise, explore, grow</span>

      <p className={styles.prefix} aria-hidden="true">
        <span>int</span>
        <span className={styles.prefixAccent}>CP</span>
        <span className={styles.caret} aria-hidden="true" />
      </p>

      {reduceMotion ? (
        <p className={styles.staticWords} aria-hidden="true">
          visualise<span className={styles.period}>.</span>{' '}
          optimise<span className={styles.period}>.</span>{' '}
          explore<span className={styles.period}>.</span>{' '}
          grow<span className={styles.period}>.</span>
        </p>
      ) : (
        <p className={styles.giant} aria-hidden="true">
          <span className={styles.sizer}>
            {SIZER_WORD}
            <span className={styles.period}>.</span>
          </span>
          <AnimatePresence mode="sync" initial={false}>
            <motion.span
              key={WORDS[index]}
              data-melting-word={WORDS[index]}
              className={styles.wordLayer}
              style={{ transformOrigin: '0% 100%' }}
              initial={{ opacity: 0, y: 16, scaleY: 1.18, scaleX: 0.94, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, scaleY: 1, scaleX: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: 24, scaleY: 0.8, scaleX: 1.06, filter: 'blur(10px)' }}
              transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
            >
              {WORDS[index]}
              <span className={styles.period}>.</span>
            </motion.span>
          </AnimatePresence>
        </p>
      )}

      <p className={styles.subtext}>
        Learn how people think &middot; Explore multiple approaches &middot; Grow together
      </p>

      {children ? <div className={styles.actions}>{children}</div> : null}

      <div className={styles.bottomRow} aria-hidden="true">
        {WORDS.map((word, i) => (
          <div
            key={word}
            data-hero-col={word}
            data-active={i === activeIndex ? 'true' : 'false'}
            className={i === activeIndex ? `${styles.col} ${styles.colActive}` : styles.col}
          >
            <p className={styles.colTitle}>
              {word}
              <span className={styles.period}>.</span>
            </p>
            <p className={styles.colDesc}>{COLUMNS[word]}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
