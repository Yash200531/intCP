'use client';

/**
 * SpotlightCard — adapted for intCP from React Bits (reactbits.dev).
 *
 * Source: https://github.com/DavidHDev/react-bits
 *   src/ts-tailwind/Components/SpotlightCard/SpotlightCard.tsx
 * License: MIT + Commons Clause (see the React Bits LICENSE).
 * Copyright (c) David Haz. Free to use in this site/product; the component
 * itself may not be sold, sublicensed, or redistributed on its own.
 *
 * intCP adaptations (owned source, TS + Tailwind, no new dependencies):
 * - Upstream's per-card RAF engine (ambient drift, flare, grain, beam shape,
 *   proximity smoothing) is dropped. intCP grids hold dozens of cards, so
 *   this keeps only the core cue: a soft radial glow that follows the pointer
 *   with direct style writes (no re-render, no RAF loop per card).
 * - Colour comes from the site's --primary token via color-mix, so light and
 *   dark themes follow automatically. Background/colour scheme untouched.
 * - Keyboard focus shows the same centred glow, whether the focusable
 *   element sits inside the card (collaborate cards) or wraps it (the
 *   <Link> around subject/problem cards, heard via a document focusin
 *   listener); touch pointers never trigger it. The glow is
 *   pointer-events-none and inert.
 * - Card surface, border and shadow stay exactly the existing .docs-card
 *   styles passed in by the caller.
 */

import { useCallback, useEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';

export interface SpotlightCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onPointerMove' | 'onPointerEnter' | 'onPointerLeave' | 'onMouseMove' | 'onMouseEnter' | 'onMouseLeave'> {
  children?: ReactNode;
  spotlightColor?: string;
  spotlightSize?: number;
  intensity?: number;
}

export default function SpotlightCard({
  children,
  className = '',
  style,
  spotlightColor = 'var(--primary)',
  spotlightSize = 280,
  intensity = 0.1,
  onFocus,
  onBlur,
  ...rest
}: SpotlightCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLSpanElement>(null);
  const hoverRef = useRef(false);

  const paint = useCallback((x: number, y: number) => {
    const glow = glowRef.current;
    if (!glow) return;
    const pct = Math.round(Math.min(1, Math.max(0, intensity)) * 100);
    glow.style.background = `radial-gradient(circle ${spotlightSize}px at ${x}px ${y}px, color-mix(in srgb, ${spotlightColor} ${pct}%, transparent), transparent 100%)`;
    glow.style.opacity = '1';
  }, [spotlightColor, spotlightSize, intensity]);

  const handleMouseMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType && event.pointerType === 'touch') return;
    const root = rootRef.current;
    if (!root) return;
    hoverRef.current = true;
    const rect = root.getBoundingClientRect();
    paint(event.clientX - rect.left, event.clientY - rect.top);
  };

  const handleMouseLeave = () => {
    hoverRef.current = false;
    const glow = glowRef.current;
    if (glow) glow.style.opacity = '0';
  };

  const handleFocus = (event: React.FocusEvent<HTMLDivElement>) => {
    const root = rootRef.current;
    if (root) {
      const rect = root.getBoundingClientRect();
      paint(rect.width / 2, rect.height / 2);
    }
    onFocus?.(event);
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!hoverRef.current) {
      const glow = glowRef.current;
      if (glow) glow.style.opacity = '0';
    }
    onBlur?.(event);
  };

  // Keyboard focus often lands on a wrapping <Link> around this card
  // (Problems/Collections cards), an ancestor the focus event never
  // bubbles through the card root to reach. Watch document focusin/out
  // for a focused element that is, contains, or is inside this card, so
  // the centred glow shows there too; links inside the card keep working
  // through the React onFocus/onBlur handlers above.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const doc = root.ownerDocument;
    const involves = (el: Element | null) =>
      !!el && (el === root || root.contains(el) || el.contains(root));
    const onFocusIn = () => {
      if (!involves(doc.activeElement)) return;
      const rect = root.getBoundingClientRect();
      paint(rect.width / 2, rect.height / 2);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (hoverRef.current) return;
      if (involves(event.relatedTarget as Element | null)) return;
      const glow = glowRef.current;
      if (glow) glow.style.opacity = '0';
    };
    doc.addEventListener('focusin', onFocusIn);
    doc.addEventListener('focusout', onFocusOut);
    return () => {
      doc.removeEventListener('focusin', onFocusIn);
      doc.removeEventListener('focusout', onFocusOut);
    };
  }, [paint]);

  const rootStyle: CSSProperties = { ...style };

  return (
    <div
      ref={rootRef}
      className={`relative overflow-hidden ${className}`.trim()}
      style={rootStyle}
      onPointerMove={handleMouseMove}
      onPointerLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      {...rest}
    >
      <span
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ opacity: 0, transition: 'opacity 350ms ease', borderRadius: 'inherit' }}
      />
      <div className="relative" style={{ height: '100%' }}>
        {children}
      </div>
    </div>
  );
}
