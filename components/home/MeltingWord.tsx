'use client';

/* Homepage melting-word pilot (own code, inspired only by the idea of a
   giant word melting from one word to the next).
   Small "intCP" eyebrow, then one giant word that melts
   visualise. -> optimise. -> visualise.
   The longest word is an invisible sizer so the line never jumps.
   Screen readers get the full phrase once; the animated copies are
   aria-hidden. Under prefers-reduced-motion both words render
   statically with no cycling, and the cycle pauses while the
   section is off-screen or the tab is hidden. */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import styles from './MeltingWord.module.css';

const WORDS = ['visualise', 'optimise'] as const;
const SIZER_WORD = 'visualise';

export default function MeltingWord() {
  const reduceMotion = useReducedMotion() === true;
  const [index, setIndex] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const visibleRef = useRef(true);

  useEffect(() => {
    const node = sectionRef.current;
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
    <section
      ref={sectionRef}
      aria-label="visualise, then optimise"
      data-melting-pilot="true"
      className={styles.section}
    >
      <span className="sr-only">visualise, then optimise</span>
      <p className={styles.eyebrow} aria-hidden="true">
        <span aria-hidden="true" className={styles.eyebrowDot} />
        intCP
      </p>

      {reduceMotion ? (
        <p className={styles.staticWords} aria-hidden="true">
          visualise<span className={styles.period}>.</span>{' '}
          optimise<span className={styles.period}>.</span>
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
              style={{ transformOrigin: '50% 100%' }}
              initial={{ opacity: 0, y: 14, scaleY: 1.16, scaleX: 0.94, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, scaleY: 1, scaleX: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: 22, scaleY: 0.82, scaleX: 1.05, filter: 'blur(10px)' }}
              transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
            >
              {WORDS[index]}
              <span className={styles.period}>.</span>
            </motion.span>
          </AnimatePresence>
        </p>
      )}

      <p className={styles.subline}>
        See how an idea moves. Then strip it down to the part that matters.
      </p>
    </section>
  );
}
