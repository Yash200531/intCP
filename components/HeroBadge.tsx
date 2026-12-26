'use client';

/* intCP hero lockup (v4): "intCP" + rotating word in a deepened
   terracotta pill. The pill's width is reserved by an invisible sizer
   showing the longest word, so the lockup never jumps or resizes as
   words rotate, and the pill is a sibling in normal flow — nothing
   ever overlaps the "P".

   v4 fix for the blank/ghosting pill seen live in dark mode: the
   previous per-character RotatingText ran in AnimatePresence
   mode="wait", which fully exits the old word (opacity 0) before the
   new one starts — leaving the orange pill visibly empty between
   words, with half-staggered letters ghosting during transitions.
   This rotator instead crossfades whole words in "sync" mode: the
   outgoing word fades out as the incoming word fades in, at the
   same centred position (only an 8px drift), both absolutely
   positioned over the sizer, so at every instant at least one word
   is partly visible and the pill can never render blank. Under
   prefers-reduced-motion the
   first word ("Practice") simply stays put, still. */

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const WORDS = ['Practice', 'Optimize', 'Visualize', 'Understand', 'Refactor'] as const;
const SIZER_WORD = 'Understand'; // longest word — reserves the pill width
const TEXT_SIZE =
  'text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-extrabold tracking-tight leading-none';

export default function HeroBadge() {
  const reduceMotion = useReducedMotion() === true;
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % WORDS.length), 2200);
    return () => clearInterval(id);
  }, [reduceMotion]);

  return (
    <div
      data-hero-lockup="true"
      className="flex flex-col lg:flex-row items-center justify-center gap-3 lg:gap-6"
    >
      <span className={`${TEXT_SIZE} text-ink font-display`}>
        int<span className="text-primary">CP</span>
      </span>

      <span
        className="relative inline-flex items-center justify-center overflow-hidden rounded-[1.15rem] px-6 py-2.5 sm:px-7 sm:py-3"
        style={{
          backgroundImage:
            'linear-gradient(120deg, color-mix(in srgb, var(--primary) 82%, #000000), var(--primary))',
          boxShadow:
            '0 16px 36px -12px color-mix(in srgb, var(--primary) 65%, transparent), inset 0 1px 0 rgba(255,255,255,0.28), inset 0 0 0 1px rgba(255,255,255,0.12)',
        }}
      >
        {/* Invisible sizer: reserves the longest word's width so the
            pill never changes size while words rotate. */}
        <span aria-hidden="true" className={`${TEXT_SIZE} invisible whitespace-nowrap text-white`}>
          {SIZER_WORD}
        </span>
        <span className="sr-only">{WORDS[index]}</span>
        <span className="absolute inset-0">
          <AnimatePresence mode="sync" initial={false}>
            <motion.span
              key={index}
              aria-hidden="true"
              data-hero-word
              className={`absolute inset-0 flex items-center justify-center whitespace-nowrap ${TEXT_SIZE} text-white`}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              {WORDS[index]}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
    </div>
  );
}
