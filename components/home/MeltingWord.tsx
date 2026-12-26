'use client';

/* Homepage hero melting word (own code).
   Composition adapted from the reference layout Yash picked: a small
   prefix line above-left, then one giant word. Here the prefix is
   "intCP" and the giant orange word melts through
   visualise. -> optimise. -> explore. -> grow.
   The longest word is an invisible sizer so the line never jumps.
   Screen readers get the full phrase once; the animated copies are
   aria-hidden. Under prefers-reduced-motion all four words render
   statically with no cycling, and the cycle pauses while the hero
   is off-screen or the tab is hidden. */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import styles from './MeltingWord.module.css';

const WORDS = ['visualise', 'optimise', 'explore', 'grow'] as const;
const SIZER_WORD = 'visualise';

export default function MeltingWord() {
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
      { threshold: 0.25 },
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

  return (
    <div ref={blockRef} data-hero-melting="true" className={styles.heroBlock}>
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
    </div>
  );
}
