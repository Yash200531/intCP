'use client';

/* /test1 pilot — ScrollStack adaptation (React Bits component pattern).
   Cards pin to a stack position as the page scrolls (window scroll),
   shrink and dim as later cards bury them, then the finished deck holds
   for holdDistance px of scrolling before it scrolls away.
   Page-wide wheel smoothing and snap are deliberately not hijacked on
   this pilot: touch, keyboard and native wheel scrolling stay native
   (smoothScroll/snap default false here, unlike the library defaults),
   so anchor jumps and focus scrolling keep working exactly as before.
   Reduced-motion visitors get a plain static flow: the effect below
   skips transforms entirely and the CSS un-stickies the cards. */

import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

type ScrollStackProps = {
  children: ReactNode;
  /** Gap between cards before they stack, in px. */
  itemDistance?: number;
  /** How far each card rests below the one before it in the stack, in px. */
  itemStackDistance?: number;
  /** Where the stack pins: px number, "%" of viewport height, or a CSS length. */
  stackPosition?: number | string;
  /** How much a card shrinks for each card stacked on top of it. */
  itemScale?: number;
  /** The smallest a buried card can shrink to. */
  baseScale?: number;
  /** How much a card darkens for each card stacked on top of it (0..1). */
  dimAmount?: number;
  /** Blur added for each card stacked on top, in px. */
  blurAmount?: number;
  /** How far buried cards lean back in 3D, in degrees. */
  tiltAmount?: number;
  /** How far buried cards turn, alternating direction, in degrees. */
  rotationAmount?: number;
  /** How long the finished stack stays pinned before scrolling away, in px. */
  holdDistance?: number;
  /** Accepted for API parity; intentionally unused — see header note. */
  smoothScroll?: boolean;
  /** Accepted for API parity; intentionally unused — see header note. */
  snap?: boolean;
  className?: string;
  itemClassName?: string;
};

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function stackBaseValue(stackPosition: number | string): string {
  if (typeof stackPosition === 'number') return `${stackPosition}px`;
  const trimmed = stackPosition.trim();
  if (trimmed.endsWith('%')) return `${parseFloat(trimmed)}vh`;
  return trimmed;
}

export default function ScrollStack({
  children,
  itemDistance = 88,
  itemStackDistance = 24,
  stackPosition = '15%',
  itemScale = 0.05,
  baseScale = 0.8,
  dimAmount = 0.14,
  blurAmount = 0,
  tiltAmount = 0,
  rotationAmount = 0,
  holdDistance = 200,
  className = '',
  itemClassName = '',
}: ScrollStackProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const items = Children.toArray(children);
  const count = items.length;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const capturedItems = itemRefs.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    let scheduled = false;
    // Natural (un-stuck) document tops and layout heights per card,
    // measured from layout boxes so transforms/sticky never pollute them.
    let docTops: number[] = [];
    let heights: number[] = [];

    const measure = () => {
      const els = itemRefs.current.filter((el): el is HTMLDivElement => el !== null);
      if (!els.length) return;
      const containerDocTop = container.getBoundingClientRect().top + window.scrollY;
      const computed = els.map((el) => getComputedStyle(el));
      docTops = [];
      heights = els.map((el) => el.offsetHeight);
      let cursor = containerDocTop;
      els.forEach((_, i) => {
        cursor += parseFloat(computed[i].marginTop || '0') || 0;
        docTops[i] = cursor;
        cursor += heights[i] + (parseFloat(computed[i].marginBottom || '0') || 0);
      });
    };

    const update = () => {
      scheduled = false;
      // Phone widths keep a plain flowing layout (see CSS): the cards are
      // taller than a phone viewport, so pinning would hide their footers.
      if (window.innerWidth < 640) {
        itemRefs.current.forEach((el) => {
          if (el) {
            el.style.transform = '';
            el.style.filter = '';
          }
        });
        return;
      }
      const els = itemRefs.current.filter((el): el is HTMLDivElement => el !== null);
      if (!els.length || docTops.length !== els.length) return;
      const scrollY = window.scrollY;
      const tops = els.map((el) => {
        const parsed = parseFloat(getComputedStyle(el).top);
        return Number.isFinite(parsed) ? parsed : 0;
      });
      // progress[j]: how far card j has travelled onto the stack (0..1).
      // It starts covering card j-1 when its top reaches that card's
      // bottom edge, and is fully stacked when it reaches its pin top.
      const progress = els.map((_, j) => {
        if (j === 0) return 0;
        const naturalTop = docTops[j] - scrollY;
        const coverBottom = tops[j - 1] + heights[j - 1];
        return clamp01((coverBottom - naturalTop) / (heights[j] || 1));
      });
      els.forEach((el, i) => {
        let buried = 0;
        for (let j = i + 1; j < els.length; j += 1) buried += progress[j];
        if (buried <= 0.001) {
          el.style.transform = '';
          el.style.filter = '';
          return;
        }
        const scale = Math.max(baseScale, 1 - itemScale * buried);
        const brightness = Math.max(0.35, 1 - dimAmount * buried);
        const blur = blurAmount * buried;
        const tilt = tiltAmount * buried;
        const rotation = rotationAmount * buried * (i % 2 === 0 ? -1 : 1);
        el.style.transform = `scale(${scale}) rotateX(${tilt}deg) rotate(${rotation}deg)`;
        el.style.filter = `brightness(${brightness})${blur > 0 ? ` blur(${blur}px)` : ''}`;
      });
    };

    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      raf = requestAnimationFrame(update);
    };

    measure();
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', () => {
      measure();
      schedule();
    });
    const observer = new ResizeObserver(() => {
      measure();
      schedule();
    });
    observer.observe(container);
    capturedItems.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      capturedItems.forEach((el) => {
        if (el) {
          el.style.transform = '';
          el.style.filter = '';
        }
      });
    };
  }, [count, itemScale, baseScale, dimAmount, blurAmount, tiltAmount, rotationAmount]);

  return (
    <div
      ref={containerRef}
      className={`a1-scroll-stack ${className}`}
      style={
        {
          '--a1-stack-base': stackBaseValue(stackPosition),
          '--a1-stack-step': `${itemStackDistance}px`,
          '--a1-stack-gap': `${itemDistance}px`,
          paddingBottom: holdDistance,
        } as CSSProperties
      }
    >
      {items.map((child, i) => (
        <div
          key={i}
          ref={(el) => {
            itemRefs.current[i] = el;
          }}
          className={`a1-scroll-stack-item ${itemClassName}`}
          style={{ '--a1-stack-i': i, zIndex: i + 1 } as CSSProperties}
        >
          {child}
        </div>
      ))}
    </div>
  );
}
