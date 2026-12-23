'use client';

/**
 * ClickSpark — adapted for intCP from React Bits (reactbits.dev).
 *
 * Source: https://github.com/DavidHDev/react-bits
 *   src/ts-tailwind/Animations/ClickSpark/ClickSpark.tsx
 * License: MIT + Commons Clause (see the React Bits LICENSE).
 * Copyright (c) David Haz. Free to use in this site/product; the component
 * itself may not be sold, sublicensed, or redistributed on its own.
 *
 * intCP adaptations (owned source, TS + Tailwind, no new dependencies):
 * - Line sparks only. Upstream's streak/dot/star shapes, glow, ring and
 *   gravity variants are dropped; intCP uses this on primary pill CTAs.
 * - prefers-reduced-motion skips bursts entirely (upstream draws a shortened
 *   burst; intCP opts out fully).
 * - Wrapper is an inline-block span so it can sit around a single pill link
 *   without changing the link's layout, focus ring, or navigation. The
 *   canvas layer is pointer-events-none and aria-hidden.
 */

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

export interface ClickSparkProps {
  children?: ReactNode;
  sparkColor?: string;
  sparkSize?: number;
  sparkRadius?: number;
  sparkCount?: number;
  sparkWidth?: number;
  duration?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

interface Burst {
  x: number;
  y: number;
  start: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  ratio: number;
  left: number;
  top: number;
  angles: number[];
  scales: number[];
}

export default function ClickSpark({
  children,
  sparkColor = '#ffffff',
  sparkSize = 12,
  sparkRadius = 26,
  sparkCount = 8,
  sparkWidth = 2,
  duration = 450,
  disabled = false,
  className = '',
  style,
}: ClickSparkProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const layerRef = useRef<HTMLSpanElement>(null);
  const settingsRef = useRef({ sparkColor, sparkSize, sparkRadius, sparkCount, sparkWidth, duration, disabled });

  useEffect(() => {
    settingsRef.current = { sparkColor, sparkSize, sparkRadius, sparkCount, sparkWidth, duration, disabled };
  });

  useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;
    if (!root || !layer) return undefined;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const bursts: Burst[] = [];
    let raf = 0;
    let lastPress = { time: -1e9, x: 0, y: 0 };

    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

    const remove = (burst: Burst) => {
      burst.canvas.remove();
      const index = bursts.indexOf(burst);
      if (index >= 0) bursts.splice(index, 1);
    };

    const frame = (now: number) => {
      raf = 0;
      const s = settingsRef.current;
      for (const burst of [...bursts]) {
        const elapsed = now - burst.start;
        const p = elapsed / s.duration;
        if (p >= 1) {
          remove(burst);
          continue;
        }
        const ctx = burst.ctx;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, burst.canvas.width, burst.canvas.height);
        ctx.setTransform(burst.ratio, 0, 0, burst.ratio, -burst.left * burst.ratio, -burst.top * burst.ratio);
        const dist = s.sparkRadius * easeOut(p);
        const fade = 1 - p;
        ctx.strokeStyle = s.sparkColor;
        ctx.fillStyle = s.sparkColor;
        ctx.globalAlpha = fade;
        ctx.lineWidth = s.sparkWidth;
        ctx.lineCap = 'round';
        burst.angles.forEach((angle, i) => {
          const len = s.sparkSize * burst.scales[i] * Math.pow(1 - p, 1.6);
          if (len <= 0.01) return;
          ctx.beginPath();
          ctx.moveTo(burst.x + Math.cos(angle) * dist, burst.y + Math.sin(angle) * dist);
          ctx.lineTo(
            burst.x + Math.cos(angle) * Math.max(0.01, dist + len),
            burst.y + Math.sin(angle) * Math.max(0.01, dist + len),
          );
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }
      if (bursts.length) raf = requestAnimationFrame(frame);
    };

    const spawn = (clientX: number, clientY: number) => {
      const s = settingsRef.current;
      if (s.disabled || reduced) return;
      const rect = root.getBoundingClientRect();
      const reach = s.sparkRadius + s.sparkSize + 8;
      const box = {
        left: Math.max(clientX - reach, 0),
        top: Math.max(clientY - reach, 0),
        right: Math.min(clientX + reach, window.innerWidth),
        bottom: Math.min(clientY + reach, window.innerHeight),
      };
      if (box.right - box.left < 1 || box.bottom - box.top < 1) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil((box.right - box.left) * ratio);
      canvas.height = Math.ceil((box.bottom - box.top) * ratio);
      Object.assign(canvas.style, {
        position: 'absolute',
        left: `${box.left - rect.left}px`,
        top: `${box.top - rect.top}px`,
        width: `${box.right - box.left}px`,
        height: `${box.bottom - box.top}px`,
        display: 'block',
        pointerEvents: 'none',
      });
      canvas.setAttribute('aria-hidden', 'true');
      layer.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        canvas.remove();
        return;
      }
      const count = Math.max(1, Math.round(s.sparkCount));
      const step = (Math.PI * 2) / count;
      const angles = Array.from({ length: count }, (_, i) => step * i + (Math.random() - 0.5) * 0.18);
      const scales = Array.from({ length: count }, () => 0.75 + Math.random() * 0.5);
      bursts.push({
        x: clientX,
        y: clientY,
        start: performance.now(),
        canvas,
        ctx,
        ratio,
        left: box.left,
        top: box.top,
        angles,
        scales,
      });
      while (bursts.length > 16) remove(bursts[0]);
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      lastPress = { time: performance.now(), x: event.clientX, y: event.clientY };
      spawn(event.clientX, event.clientY);
    };

    const onClick = (event: MouseEvent) => {
      if (event.detail === 0) {
        const target = event.target instanceof Element ? event.target : root;
        const trect = target.getBoundingClientRect();
        spawn(trect.left + trect.width / 2, trect.top + trect.height / 2);
        return;
      }
      if ('pointerType' in event && event.pointerType === 'mouse') return;
      const recent =
        performance.now() - lastPress.time < 700 &&
        Math.hypot(event.clientX - lastPress.x, event.clientY - lastPress.y) < 12;
      if (!recent) spawn(event.clientX, event.clientY);
    };

    root.addEventListener('pointerdown', onPointerDown);
    root.addEventListener('click', onClick);
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener('pointerdown', onPointerDown);
      root.removeEventListener('click', onClick);
      for (const burst of [...bursts]) remove(burst);
    };
  }, []);

  return (
    <span
      ref={rootRef}
      className={`relative inline-block ${className}`.trim()}
      style={style}
    >
      {children}
      <span
        ref={layerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-visible"
        style={{ zIndex: 1 }}
      />
    </span>
  );
}
