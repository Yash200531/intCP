'use client';

import { motion } from 'motion/react';
import RotatingText from '@/components/RotatingText';

export default function HeroBadge() {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
      {/* Static intCP text — LEFT */}
      <span className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-ink font-display">
        int<span className="text-primary">CP</span>
      </span>

      {/* Animated badge — RIGHT */}
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="inline-flex items-center justify-center px-6 py-3 rounded-2xl bg-primary overflow-hidden"
      >
        <RotatingText
          texts={['Practice', 'Optimize', 'Visualize', 'Understand', 'Refactor']}
          rotationInterval={2000}
          staggerDuration={0.03}
          staggerFrom="first"
          mainClassName="text-white font-extrabold tracking-tight text-4xl sm:text-5xl md:text-6xl justify-center"
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        />
      </motion.span>
    </div>
  );
}
