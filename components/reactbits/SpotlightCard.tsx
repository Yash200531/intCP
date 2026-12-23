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
 * - Keyboard focus inside the card shows the same centred glow; touch
 *   pointers never trigger it. The glow is pointer-events-none and inert.
 * - Card surface, border and shadow stay exactly the existing .docs-card
 *   styles passed in by the caller.
 */

import { useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';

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

  const paint = (x: number, y: number) => {
    const glow = glowRef.current;
    if (!glow) return;
    const pct = Math.round(Math.min(1, Math.max(0, intensity)) * 100);
    glow.style.background = `radial-gradient(circle ${spotlightSize}px at ${x}px ${y}px, color-mix(in srgb, ${spotlightColor} ${pct}%, transparent), transparent 100%)`;
    glow.style.opacity = '1';
  };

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
