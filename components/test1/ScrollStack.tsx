'use client';

/* /test1 pilot — ScrollStack adaptation (React Bits component pattern).
   Cards pin to a stack position as the page scrolls (window scroll),
   shrink and dim as later cards bury them, then the finished deck holds
   for holdDistance px of scrolling before it scrolls away as one deck.
   The trailing spacer inside the container (rather than padding) is
   what gives the last card a sticky range to pin into: a sticky card
   can never travel past its containing block's content bottom, so
   without in-flow room after it the last card never settles and the
   buried cards start sliding away while the incoming card is still
   travelling — the overlap reads as a snap instead of a stack.
   smoothScroll (library default true) glides mouse-wheel scrolling
   frame by frame so each notch becomes continuous motion; touch,
   keyboard, scrollbar and anchor scrolling stay native and resync the
   glide instantly. snap stays off, as in the library default.
   Smooth refresh: card scale/dim progress is eased toward its scroll
   target with a frame-rate-independent exponential (dt-based, so a
   120Hz display gets twice as many, half-size steps as a 60Hz one and
   lands in the same time), and transforms carry translateZ(0) so the
   GPU composites them instead of repainting on the CPU thread.
   Reduced-motion visitors get a plain static flow: the effect below
   skips transforms and the glide entirely and the CSS un-stickies
   the cards. */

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
  /** Glide mouse-wheel scrolling smoothly (library default true).
      Touch, keyboard and scrollbar scrolling stay native. */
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
  smoothScroll = true,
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
    // Natural (un-stuck) document tops, layout heights and sticky pin
    // tops per card, measured from layout boxes so transforms/sticky
    // never pollute them.
    let docTops: number[] = [];
    let heights: number[] = [];
    let pinTops: number[] = [];
    // Eased progress actually painted, per card. Frame-rate independent:
    // each rAF moves it toward the scroll target by 1-exp(-dt/60), so
    // the motion takes the same wall-clock time at 60Hz and 120Hz while
    // the 120Hz screen shows twice as many smaller steps (no judder).
    let displayProgress: number[] = [];
    let lastUpdateTime = 0;
    let lastSeenScrollY = -1;

    const measure = () => {
      displayProgress = [];
      lastSeenScrollY = -1;
      const els = itemRefs.current.filter((el): el is HTMLDivElement => el !== null);
      if (!els.length) return;
      const containerDocTop = container.getBoundingClientRect().top + window.scrollY;
      const computed = els.map((el) => getComputedStyle(el));
      docTops = [];
      heights = els.map((el) => el.offsetHeight);
      pinTops = computed.map((cs) => {
        const parsed = parseFloat(cs.top);
        return Number.isFinite(parsed) ? parsed : 0;
      });
      let cursor = containerDocTop;
      els.forEach((_, i) => {
        cursor += parseFloat(computed[i].marginTop || '0') || 0;
        docTops[i] = cursor;
        cursor += heights[i] + (parseFloat(computed[i].marginBottom || '0') || 0);
      });
    };

    const update = (now: number = performance.now()) => {
      scheduled = false;
      // Phone widths keep a plain flowing layout (see CSS): the cards are
      // taller than a phone viewport, so pinning would hide their footers.
      if (window.innerWidth < 640) {
        displayProgress = [];
        lastSeenScrollY = -1;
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
      const tops = pinTops.length === els.length
        ? pinTops
        : els.map((el) => {
            const parsed = parseFloat(getComputedStyle(el).top);
            return Number.isFinite(parsed) ? parsed : 0;
          });
      // progress[j]: how far card j has travelled onto the stack (0..1).
      // It starts covering card j-1 when its top reaches that card's
      // bottom edge, and is fully stacked when it reaches its pin top.
      const targetProgress = els.map((_, j) => {
        if (j === 0) return 0;
        const naturalTop = docTops[j] - scrollY;
        const coverBottom = tops[j - 1] + heights[j - 1];
        return clamp01((coverBottom - naturalTop) / (heights[j] || 1));
      });
      // Ease the painted progress toward the target (see state note).
      // A large jump (anchor, scrollbar drag, programmatic scroll) snaps
      // straight to the target so the deck never lags a teleport.
      const jumped =
        lastSeenScrollY >= 0 && Math.abs(scrollY - lastSeenScrollY) > window.innerHeight * 0.75;
      lastSeenScrollY = scrollY;
      if (displayProgress.length !== els.length) {
        displayProgress = targetProgress.slice();
      } else if (jumped) {
        displayProgress = targetProgress.slice();
      } else {
        const dt = lastUpdateTime ? Math.min(Math.max(now - lastUpdateTime, 0), 100) : 16;
        const factor = 1 - Math.exp(-dt / 60);
        let settling = false;
        displayProgress = displayProgress.map((value, j) => {
          const target = targetProgress[j];
          const next = value + (target - value) * factor;
          if (Math.abs(target - next) < 0.0005) return target;
          settling = true;
          return next;
        });
        // Keep painting until the eased values land, even if the scroll
        // position itself stops changing (e.g. end of a wheel glide).
        if (settling) schedule();
      }
      lastUpdateTime = now;
      const progress = displayProgress;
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
        el.style.transform = `translateZ(0) scale(${scale}) rotateX(${tilt}deg) rotate(${rotation}deg)`;
        el.style.filter = `brightness(${brightness})${blur > 0 ? ` blur(${blur}px)` : ''}`;
      });
    };

    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      raf = requestAnimationFrame((time) => update(time));
    };

    /* Wheel glide: turn each wheel notch into continuous motion toward
       an accumulated target (the reference component's smoothScroll).
       Only mouse wheel is intercepted; every other scroll source stays
       native and simply resyncs the target via onExternalScroll. */
    let glideRaf = 0;
    let gliding = false;
    let targetY = window.scrollY;
    let currentY = window.scrollY;
    let lastGlideTime = 0;

    const maxScrollY = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const glideStep = (now: number) => {
      if (!gliding) return;
      const dt = lastGlideTime ? Math.min(now - lastGlideTime, 100) : 16;
      lastGlideTime = now;
      const remaining = targetY - currentY;
      if (Math.abs(remaining) < 0.4) {
        currentY = targetY;
        window.scrollTo({ top: currentY, behavior: 'instant' });
        gliding = false;
        return;
      }
      const factor = 1 - Math.exp(-dt / 70);
      currentY += remaining * factor;
      window.scrollTo({ top: currentY, behavior: 'instant' });
      glideRaf = requestAnimationFrame(glideStep);
    };

    const onWheel = (event: WheelEvent) => {
      if (window.innerWidth < 640) return;
      if (event.ctrlKey || event.metaKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      // Leave the wheel to any inner region that can still scroll that
      // way (textareas, code panes, dropdowns), like native scrolling.
      let node: HTMLElement | null = event.target as HTMLElement | null;
      while (node && node !== document.body) {
        const overflowY = window.getComputedStyle(node).overflowY;
        if (
          (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
          node.scrollHeight > node.clientHeight + 2
        ) {
          const atStart = node.scrollTop <= 0;
          const atEnd = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
          if ((event.deltaY > 0 && !atEnd) || (event.deltaY < 0 && !atStart)) return;
        }
        node = node.parentElement;
      }
      if (!gliding) {
        targetY = window.scrollY;
        currentY = window.scrollY;
      }
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      targetY = Math.min(maxScrollY(), Math.max(0, targetY + event.deltaY * unit));
      event.preventDefault();
      if (!gliding) {
        gliding = true;
        lastGlideTime = 0;
        glideRaf = requestAnimationFrame(glideStep);
      }
    };

    const onExternalScroll = () => {
      // Scroll events arrive asynchronously, after our own scrollTo has
      // already returned, so identity is checked by position: events
      // landing where the glide put the page are ours; anything else
      // (keyboard, scrollbar, touch, anchor) resyncs and stops the glide.
      if (Math.abs(window.scrollY - currentY) <= 2) return;
      gliding = false;
      cancelAnimationFrame(glideRaf);
      targetY = window.scrollY;
      currentY = window.scrollY;
    };

    measure();
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', () => {
      measure();
      targetY = Math.min(targetY, maxScrollY());
      schedule();
    });
    if (smoothScroll) {
      window.addEventListener('wheel', onWheel, { passive: false });
      window.addEventListener('scroll', onExternalScroll, { passive: true });
    }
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
      cancelAnimationFrame(glideRaf);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onExternalScroll);
      capturedItems.forEach((el) => {
        if (el) {
          el.style.transform = '';
          el.style.filter = '';
        }
      });
    };
  }, [count, itemScale, baseScale, dimAmount, blurAmount, tiltAmount, rotationAmount, smoothScroll]);

  return (
    <div
      ref={containerRef}
      className={`a1-scroll-stack ${className}`}
      style={
        {
          '--a1-stack-base': stackBaseValue(stackPosition),
          '--a1-stack-step': `${itemStackDistance}px`,
          '--a1-stack-gap': `${itemDistance}px`,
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
      {/* In-flow hold room: extends the container content box so the
          last card can pin and the deck holds before scrolling away.
          Collapses to nothing in the phone / reduced-motion flows. */}
      <div aria-hidden="true" className="a1-scroll-stack-spacer" style={{ height: holdDistance }} />
    </div>
  );
}
