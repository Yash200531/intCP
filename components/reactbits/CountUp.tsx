'use client';

/**
 * CountUp — adapted for intCP from React Bits (reactbits.dev).
 *
 * Source: https://github.com/DavidHDev/react-bits
 *   src/ts-tailwind/TextAnimations/CountUp/CountUp.tsx
 * License: MIT + Commons Clause (see the React Bits LICENSE).
 * Copyright (c) David Haz. Free to use in this site/product; the component
 * itself may not be sold, sublicensed, or redistributed on its own.
 *
 * intCP adaptations (owned source, TS + Tailwind, motion already in deps):
 * - Count mode only. Upstream's roll/compact/spring/replay modes are dropped;
 *   intCP only needs plain integer stats that count up when scrolled into view.
 * - The final value renders on the server and stays until the animation
 *   actually starts, so no-JS / failed hydration never shows a stuck "0".
 * - prefers-reduced-motion renders the final value immediately, no tween.
 * - The animating text is aria-hidden; a screen-reader-only span carries the
 *   final formatted value. Tabular numerals keep digit width stable.
 */

import { animate } from 'motion/react';
import { useEffect, useRef, type CSSProperties } from 'react';

export interface CountUpProps {
  to: number;
  from?: number;
  duration?: number;
  delay?: number;
  separator?: string;
  decimals?: number;
  className?: string;
  style?: CSSProperties;
}

export default function CountUp({
  to,
  from = 0,
  duration = 1.6,
  delay = 0,
  separator = ',',
  decimals = 0,
  className,
  style,
}: CountUpProps) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  const format = (value: number) => {
    const fixed = value.toFixed(decimals);
    const [int, frac] = fixed.split('.');
    const grouped = separator ? int.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : int;
    return frac ? `${grouped}.${frac}` : grouped;
  };

  const finalText = format(to);

  useEffect(() => {
    const wrap = wrapRef.current;
    const text = textRef.current;
    if (!wrap || !text) return undefined;

    const formatValue = (value: number) => {
      const fixed = value.toFixed(decimals);
      const [int, frac] = fixed.split('.');
      const grouped = separator ? int.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : int;
      return frac ? `${grouped}.${frac}` : grouped;
    };

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      text.textContent = formatValue(to);
      return undefined;
    }

    let controls: ReturnType<typeof animate> | null = null;
    let started = false;

    const observer = new IntersectionObserver(
      (entries) => {
        if (started || !entries.some((entry) => entry.isIntersecting)) return;
        started = true;
        observer.disconnect();
        text.textContent = formatValue(from);
        controls = animate(from, to, {
          duration,
          delay,
          ease: (t: number) => 1 - Math.pow(1 - t, 3),
          onUpdate: (latest) => {
            text.textContent = formatValue(latest);
          },
          onComplete: () => {
            text.textContent = formatValue(to);
          },
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
    );

    observer.observe(wrap);
    return () => {
      observer.disconnect();
      controls?.stop();
    };
  }, [to, from, duration, delay, separator, decimals]);

  return (
    <span
      ref={wrapRef}
      className={className}
      style={{ fontVariantNumeric: 'tabular-nums', ...style }}
    >
      <span ref={textRef} aria-hidden="true">
        {finalText}
      </span>
      <span className="sr-only">{finalText}</span>
    </span>
  );
}
