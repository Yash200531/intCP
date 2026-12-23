'use client';

/**
 * LineSidebar — adapted for intCP from React Bits (reactbits.dev).
 *
 * Source: https://github.com/DavidHDev/react-bits
 *   src/ts-tailwind/Components/LineSidebar/LineSidebar.tsx
 * License: MIT + Commons Clause (see the React Bits LICENSE).
 * Copyright (c) David Haz. Free to use in this site/product; the component
 * itself may not be sold, sublicensed, or redistributed on its own.
 *
 * intCP adaptations (owned source, TS + Tailwind, no new dependencies):
 * - Items are real anchor links with scroll-spy active state passed in by
 *   the parent wrapper, instead of upstream click-only <li> labels.
 * - Site palette via CSS variables (--primary / --ink-muted-80 / --hairline)
 *   instead of the default purple, so light/dark themes follow automatically.
 * - Cursor-proximity shift only runs for fine pointers with motion allowed;
 *   touch/reduced-motion render the list statically (no shift, no easing).
 * - Compact sizes for the walkthrough rail (shorter markers, smaller shift,
 *   no index numbers) so it fits the 200px contents column without overflow.
 */

import { useRef, useState, useCallback, useEffect, useSyncExternalStore, type CSSProperties } from 'react';

type Falloff = 'linear' | 'smooth' | 'sharp';

export interface LineSidebarItem {
  id: string;
  title: string;
}

export interface LineSidebarProps {
  items?: string[];
  /** intCP contents mode: rich items with anchor hrefs + scroll-spy. */
  tocItems?: LineSidebarItem[];
  /** Index of the scroll-spied section (contents mode). */
  activeIndex?: number | null;
  accentColor?: string;
  textColor?: string;
  markerColor?: string;
  showIndex?: boolean;
  showMarker?: boolean;
  proximityRadius?: number;
  maxShift?: number;
  falloff?: Falloff;
  markerLength?: number;
  markerGap?: number;
  tickScale?: number;
  scaleTick?: boolean;
  itemGap?: number;
  fontSize?: number;
  smoothing?: number;
  defaultActive?: number | null;
  onItemClick?: (index: number, label: string) => void;
  className?: string;
}

const FALLOFF_CURVES: Record<Falloff, (p: number) => number> = {
  linear: p => p,
  smooth: p => p * p * (3 - 2 * p),
  sharp: p => p * p * p
};

const DEFAULT_ITEMS = [
  'Overview',
  'Components',
  'Animations',
  'Backgrounds',
  'Showcase',
  'Playground',
  'Templates',
  'Changelog',
  'Community',
  'Resources',
  'Documentation',
  'Support'
];

const LineSidebar = ({
  items = DEFAULT_ITEMS,
  tocItems,
  activeIndex: controlledActiveIndex,
  accentColor = '#A855F7',
  textColor = '#c4c4c4',
  markerColor = '#6c6c6c',
  showIndex = true,
  showMarker = true,
  proximityRadius = 100,
  maxShift = 30,
  falloff = 'smooth',
  markerLength = 60,
  markerGap = 0,
  tickScale = 0.5,
  scaleTick = true,
  itemGap = 20,
  fontSize = 1.1,
  smoothing = 100,
  defaultActive = null,
  onItemClick,
  className = ''
}: LineSidebarProps) => {
  const listRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const targetsRef = useRef<number[]>([]);
  const currentRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef(0);
  const activeRef = useRef<number | null>(defaultActive);
  const smoothingRef = useRef(smoothing);
  const [activeIndex, setActiveIndex] = useState<number | null>(defaultActive);

  useEffect(() => {
    activeRef.current = activeIndex;
  }, [activeIndex]);
  useEffect(() => {
    smoothingRef.current = smoothing;
  }, [smoothing]);

  // intCP: proximity animation only for fine pointers with motion allowed.
  // Touch / reduced-motion render statically (no shift, no easing loop).
  const animateOk = useSyncExternalStore(
    useCallback((onStoreChange) => {
      const fineMql = window.matchMedia('(pointer: fine)');
      const motionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
      fineMql.addEventListener('change', onStoreChange);
      motionMql.addEventListener('change', onStoreChange);
      return () => {
        fineMql.removeEventListener('change', onStoreChange);
        motionMql.removeEventListener('change', onStoreChange);
      };
    }, []),
    () =>
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false
  );
  const animateRef = useRef(animateOk);
  useEffect(() => {
    animateRef.current = animateOk;
  }, [animateOk]);

  // In contents mode the parent scroll-spy wins over internal click state.
  const resolvedActive = controlledActiveIndex !== undefined ? controlledActiveIndex : activeIndex;

  // Single rAF loop that eases every item's --effect toward its target using
  // frame-rate independent exponential smoothing, so color, shift and scale
  // all move together without staggering CSS transitions.
  const resolvedActiveRef = useRef(resolvedActive);
  useEffect(() => {
    resolvedActiveRef.current = resolvedActive;
  }, [resolvedActive]);

  const frameStepRef = useRef<(now: number) => void>(() => {});
  const runFrame = useCallback((now: number) => {
    if (!animateRef.current) {
      rafRef.current = null;
      return;
    }
    const dt = Math.min((now - lastRef.current) / 1000, 0.05);
    lastRef.current = now;
    const tau = Math.max(smoothingRef.current, 1) / 1000;
    const k = 1 - Math.exp(-dt / tau);

    let moving = false;
    const items = itemRefs.current;
    for (let i = 0; i < items.length; i++) {
      const el = items[i];
      if (!el) continue;
      const target = Math.max(targetsRef.current[i] || 0, resolvedActiveRef.current === i ? 1 : 0);
      const cur = currentRef.current[i] || 0;
      const next = cur + (target - cur) * k;
      const settled = Math.abs(target - next) < 0.0015;
      const value = settled ? target : next;
      currentRef.current[i] = value;
      el.style.setProperty('--effect', value.toFixed(4));
      if (!settled) moving = true;
    }

    rafRef.current = moving ? requestAnimationFrame(ts => frameStepRef.current(ts)) : null;
  }, []);

  useEffect(() => {
    frameStepRef.current = runFrame;
  }, [runFrame]);

  const startLoop = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
    }
    lastRef.current = performance.now();
    rafRef.current = requestAnimationFrame(ts => frameStepRef.current(ts));
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLUListElement>) => {
      if (!animateRef.current) return;
      const list = listRef.current;
      if (!list) return;
      const rect = list.getBoundingClientRect();
      const pointerY = e.clientY - rect.top;
      const ease = FALLOFF_CURVES[falloff] ?? FALLOFF_CURVES.linear;
      const items = itemRefs.current;
      for (let i = 0; i < items.length; i++) {
        const el = items[i];
        if (!el) continue;
        const center = el.offsetTop + el.offsetHeight / 2;
        const distance = Math.abs(pointerY - center);
        targetsRef.current[i] = ease(Math.max(0, 1 - distance / proximityRadius));
      }
      startLoop();
    },
    [falloff, proximityRadius, startLoop]
  );

  const handlePointerLeave = useCallback(() => {
    if (!animateRef.current) return;
    targetsRef.current = targetsRef.current.map(() => 0);
    startLoop();
  }, [startLoop]);

  const handleClick = useCallback(
    (index: number, label: string) => {
      setActiveIndex(index);
      onItemClick?.(index, label);
    },
    [onItemClick]
  );

  // Restart on BOTH internal clicks and controlled scroll-spy changes:
  // the loop stops once every item settles, so a prop-only active change
  // (natural scrolling) would otherwise leave --effect frozen on the
  // previously active item even though aria-current moved.
  useEffect(() => {
    if (animateOk) startLoop();
  }, [activeIndex, resolvedActive, animateOk, startLoop]);

  useEffect(
    () => () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    },
    []
  );

  const tickClass = showMarker
    ? `after:absolute after:left-[calc(-1*var(--marker-length)-var(--marker-gap))] after:top-[calc(100%+var(--item-gap)/2)] after:h-px after:opacity-50 after:content-[''] last:after:content-none after:[background-color:var(--marker-color)] after:[width:calc(var(--marker-length)*var(--tick-scale))] ${
        scaleTick
          ? "after:origin-left after:[transform:translateY(-50%)_scaleX(calc(0.7+var(--effect,0)*0.6))]"
          : 'after:-translate-y-1/2'
      }`
    : '';

  const isTocMode = Array.isArray(tocItems) && tocItems.length > 0;
  const tocLabels = isTocMode ? tocItems.map(t => t.title) : items;
  const effectiveMaxShift = animateOk ? maxShift : 0;

  return (
    <nav
      aria-label={isTocMode ? 'Table of contents' : undefined}
      className={`relative flex justify-start${showMarker ? ' [padding-left:calc(var(--marker-length)+var(--marker-gap))]' : ''}${className ? ` ${className}` : ''}`}
      style={
        {
          '--accent-color': accentColor,
          '--text-color': textColor,
          '--marker-color': markerColor,
          '--marker-length': `${markerLength}px`,
          '--marker-gap': `${markerGap}px`,
          '--tick-scale': tickScale,
          '--max-shift': `${effectiveMaxShift}px`,
          '--item-gap': `${itemGap}px`,
          '--font-size': `${fontSize}rem`,
          '--smoothing': `${smoothing}ms`,
          // intCP: in static (touch / reduced-motion) mode the active
          // section still reads through the --effect fallback below.
          '--ls-active-effect': animateOk ? 'var(--effect, 0)' : '0'
        } as CSSProperties
      }
    >
      <ul
        ref={listRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="m-0 flex list-none flex-col py-1 [gap:var(--item-gap)] p-0"
      >
        {tocLabels.map((label, index) => {
          const isActive = resolvedActive === index;
          const tocItem = isTocMode ? tocItems[index] : null;
          const liClass = `relative before:absolute before:-inset-x-2 before:-inset-y-[6px] before:content-[''] ${tickClass}`;
          const markerSpan = showMarker ? (
            <span
              aria-hidden="true"
              className="absolute left-[calc(-1*var(--marker-length)-var(--marker-gap))] top-1/2 h-px w-[length:var(--marker-length)] origin-left [background-color:color-mix(in_srgb,var(--accent-color)_calc(var(--effect,0)*100%),var(--marker-color))] [transform:translateY(-50%)_scaleX(calc(0.7+var(--effect,0)*0.5))]"
            />
          ) : null;
          const labelSpan = (
            <span
              className={`relative inline-flex items-baseline leading-[1.35] [color:color-mix(in_srgb,var(--accent-color)_calc(var(--effect,0)*100%),var(--text-color))] [font-size:var(--font-size)] [transform:translateX(calc(var(--effect,0)*var(--max-shift)))] ${isActive && !animateOk ? 'font-medium [color:var(--accent-color)]' : ''} ${isActive && animateOk ? 'font-medium' : ''}`}
              style={isActive && !animateOk ? { ['--effect' as string]: '1' } as CSSProperties : undefined}
            >
              {showIndex && (
                <span className="mr-[0.6rem] font-mono text-[0.85em] [opacity:calc(0.55+var(--effect,0)*0.45)]">
                  {String(index + 1).padStart(2, '0')}
                </span>
              )}
              <span>{label}</span>
            </span>
          );
          if (tocItem) {
            return (
              <li key={`${tocItem.id}-${index}`} ref={el => { itemRefs.current[index] = el; }} aria-current={isActive ? 'location' : undefined} className={liClass}>
                {markerSpan}
                <a
                  href={`#${tocItem.id}`}
                  onClick={e => {
                    e.preventDefault();
                    handleClick(index, label);
                    const el = document.getElementById(tocItem.id);
                    if (el) el.scrollIntoView({ behavior: animateOk ? 'smooth' : 'auto' });
                  }}
                  className="relative block rounded-r focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {labelSpan}
                </a>
              </li>
            );
          }
          return (
            <li
              key={`${label}-${index}`}
              ref={el => {
                itemRefs.current[index] = el;
              }}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => handleClick(index, label)}
              className={`relative cursor-pointer ${liClass}`}
            >
              {markerSpan}
              {labelSpan}
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default LineSidebar;
