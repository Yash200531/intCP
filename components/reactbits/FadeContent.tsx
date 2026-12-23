'use client';

/**
 * FadeContent — adapted for intCP from React Bits (reactbits.dev).
 *
 * Source: https://github.com/DavidHDev/react-bits
 *   src/ts-tailwind/Animations/FadeContent/FadeContent.tsx
 * License: MIT + Commons Clause (see the React Bits LICENSE).
 * Copyright (c) David Haz. Free to use in this site/product; the component
 * itself may not be sold, sublicensed, or redistributed on its own.
 *
 * intCP adaptations (owned source, TS + Tailwind, no GSAP/ScrollTrigger):
 * - Upstream's noise-effect looks (dissolve/mist/pixel), scrub, exit and
 *   disappear modes are dropped. intCP only needs one gentle entrance:
 *   fade + a short rise, once, when the block scrolls into view.
 * - Content renders fully visible on the server / without JS. The hidden
 *   start state is applied to the DOM node in a layout effect (before paint)
 *   only when motion is allowed, so no-JS visitors and reduced-motion users
 *   never wait on invisible content. No state, no scroll listeners: one
 *   IntersectionObserver writes the revealed styles directly.
 */

import { useLayoutEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';

export interface FadeContentProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  duration?: number;
  delay?: number;
  y?: number;
}

export default function FadeContent({
  children,
  duration = 0.7,
  delay = 0,
  y = 18,
  className,
  style,
  ...rest
}: FadeContentProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    el.style.transition = `opacity ${duration}s ease ${delay}ms, transform ${duration}s ease ${delay}ms`;
    el.style.opacity = '0';
    el.style.transform = `translateY(${y}px)`;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        el.style.opacity = '1';
        el.style.transform = 'none';
        observer.disconnect();
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [duration, delay, y]);

  return (
    <div ref={ref} className={className} style={style} {...rest}>
      {children}
    </div>
  );
}
