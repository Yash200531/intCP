'use client';

/* intCP hero lockup (v3): "intCP" + rotating word in a deepened
   terracotta pill. The pill's width is reserved by an invisible sizer
   showing the longest word, so the lockup never jumps or resizes as
   words rotate (MiniDev rotating-word pattern), and the pill is a
   sibling in normal flow — nothing ever overlaps the "P".
   Rotation stops on the first word under prefers-reduced-motion. */

import { motion, useReducedMotion } from 'motion/react';
import RotatingText from '@/components/RotatingText';

const WORDS = ['Practice', 'Optimize', 'Visualize', 'Understand', 'Refactor'] as const;
const SIZER_WORD = 'Understand'; // longest word — reserves the pill width
const TEXT_SIZE =
  'text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-extrabold tracking-tight leading-none';

export default function HeroBadge() {
  const reduceMotion = useReducedMotion();

  return (
    <div
      data-hero-lockup="true"
      className="flex flex-col lg:flex-row items-center justify-center gap-3 lg:gap-6"
    >
      <span className={`${TEXT_SIZE} text-ink font-display`}>
        int<span className="text-primary">CP</span>
      </span>

      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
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
        <span className="absolute inset-0 flex items-center justify-center">
          <RotatingText
            texts={[...WORDS]}
            auto={reduceMotion !== true}
            rotationInterval={2000}
            staggerDuration={0.03}
            staggerFrom="first"
            mainClassName={`${TEXT_SIZE} justify-center text-white`}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          />
        </span>
      </motion.span>
    </div>
  );
}
