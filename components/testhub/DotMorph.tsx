'use client';

import { useEffect, useRef } from 'react';

type DotMorphProps = {
  texts: string[];
  className?: string;
  holdSeconds?: number;
  step?: number;
  glyphScale?: number;
};

const SPECK_COLORS = ['#e56aa0', '#3fbf8f', '#5b8def', '#e8a13c', '#e05d4d'];

type Pt = { x: number; y: number };
type Dot = Pt & {
  vx: number; vy: number; tx: number; ty: number; ox: number; oy: number;
  px: number; py: number; parked: boolean;
  color: string; bright: string; speck: number; phase: number;
};

export default function DotMorph({ texts, className, holdSeconds = 5.5, step = 7, glyphScale = 0.68 }: DotMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;
    let dots: Dot[] = [];
    let field: Pt[] = [];
    let samples: Pt[][] = [];
    let shapeIndex = 0;
    let nextMorphAt = 0;
    let dotsReady = false;
    let lastNow = 0;
    let resizeTimer = 0;
    const pointer = { tx: -9999, ty: -9999, x: -9999, y: -9999, active: false };
    const RADIUS = 132;
    const RADIUS2 = RADIUS * RADIUS;
    const baseSize = Math.min(4.4, Math.max(2.8, step * 0.66));

    const sample = (text: string, w: number, h: number): Pt[] => {
      const off = document.createElement('canvas');
      off.width = Math.max(2, Math.round(w));
      off.height = Math.max(2, Math.round(h));
      const octx = off.getContext('2d');
      if (!octx) return [];
      let size = h * glyphScale;
      const setFont = () => { octx.font = `600 ${Math.floor(size)}px Georgia, serif`; };
      setFont();
      while (octx.measureText(text).width > w * 0.92 && size > 14) { size *= 0.92; setFont(); }
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillStyle = '#000';
      octx.fillText(text, w / 2, h / 2 + size * 0.03);
      const data = octx.getImageData(0, 0, off.width, off.height).data;
      const pts: Pt[] = [];
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          const a = data[((y | 0) * off.width + (x | 0)) * 4 + 3];
          if (a > 100) pts.push({ x, y });
        }
      }
      return pts;
    };

    // Assign the whole pool to a shape: the pool is sized to the densest
    // text, so every target point gets its own dot (dense, readable) and
    // leftover dots park as faint background specks instead of forcing
    // one text's dots to cover another text's points sparsely.
    const assignShape = (index: number) => {
      const pts = samples[index];
      if (!pts || !dots.length) return;
      const shuffled = [...pts];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        const tmp = shuffled[i];
        shuffled[i] = shuffled[j];
        shuffled[j] = tmp;
      }
      dots.forEach((d, i) => {
        if (i < shuffled.length) {
          d.tx = shuffled[i].x;
          d.ty = shuffled[i].y;
          d.parked = false;
        } else {
          d.tx = d.px;
          d.ty = d.py;
          d.parked = true;
        }
      });
    };

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(1.75, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      field = Array.from({ length: 240 }, () => ({ x: Math.random() * w, y: Math.random() * h }));
      samples = texts.map((t) => sample(t, w, h));
      const pool = Math.max(1, ...samples.map((s) => s.length));
      const keepX = dots.map((d) => ({ x: d.x, y: d.y, vx: d.vx, vy: d.vy, ox: d.ox, oy: d.oy, px: d.px, py: d.py }));
      dots = Array.from({ length: pool }, (_, i) => {
        const old = keepX[i % Math.max(1, keepX.length)];
        const shade = 20 + ((i * 37) % 44);
        return {
          x: old?.x ?? Math.random() * w,
          y: old?.y ?? Math.random() * h,
          vx: old?.vx ?? 0,
          vy: old?.vy ?? 0,
          tx: 0, ty: 0, ox: old?.ox ?? 0, oy: old?.oy ?? 0,
          px: old?.px ?? Math.random() * w,
          py: old?.py ?? Math.random() * h,
          parked: false,
          color: `hsl(45 5% ${shade}%)`,
          bright: `hsl(45 9% ${Math.max(9, shade - 26)}%)`,
          speck: i % 97 === 13 ? (i * 7) % SPECK_COLORS.length : -1,
          phase: (i % 23) * 0.7,
        };
      });
      assignShape(shapeIndex);
      dotsReady = dots.length > 0;
      nextMorphAt = performance.now() + holdSeconds * 1000;
    };

    const draw = (now: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dt = Math.min(3, Math.max(0.25, lastNow ? (now - lastNow) / 16.7 : 1));
      lastNow = now;
      const spring = 0.085 * dt;
      const damp = Math.pow(0.79, dt);
      const lag = 1 - Math.pow(0.82, dt);
      const offLag = 1 - Math.pow(0.86, dt);
      if (pointer.active) {
        pointer.x += (pointer.tx - pointer.x) * lag;
        pointer.y += (pointer.ty - pointer.y) * lag;
      }
      const px = pointer.x;
      const py = pointer.y;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(60,58,52,0.15)';
      for (const p of field) ctx.fillRect(p.x, p.y, 1.8, 1.8);
      if (!dotsReady) return;
      if (!reduced && texts.length > 1 && now > nextMorphAt) {
        shapeIndex = (shapeIndex + 1) % texts.length;
        assignShape(shapeIndex);
        nextMorphAt = now + holdSeconds * 1000;
      }
      for (const d of dots) {
        if (!reduced) {
          d.vx += (d.tx - d.x) * spring;
          d.vy += (d.ty - d.y) * spring;
          d.vx *= damp; d.vy *= damp;
          d.x += d.vx * dt; d.y += d.vy * dt;
          if (Math.abs(d.tx - d.x) < 0.4 && Math.abs(d.ty - d.y) < 0.4) { d.x = d.tx; d.y = d.ty; d.vx = 0; d.vy = 0; }
        } else {
          d.x = d.tx; d.y = d.ty;
        }
        let size = d.parked ? 1.7 : baseSize;
        let hot = 0;
        if (!reduced && pointer.active && !d.parked) {
          const dx = d.x - px;
          const dy = d.y - py;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < RADIUS2) {
            const dist = Math.sqrt(dist2) || 0.001;
            hot = 1 - dist / RADIUS;
            const push = hot * hot * 10;
            d.ox += ((dx / dist) * push - d.ox) * offLag;
            d.oy += ((dy / dist) * push - d.oy) * offLag;
            size = baseSize + hot * 1.6;
          } else {
            d.ox += (0 - d.ox) * offLag;
            d.oy += (0 - d.oy) * offLag;
          }
        } else if (d.ox || d.oy) {
          d.ox += (0 - d.ox) * offLag;
          d.oy += (0 - d.oy) * offLag;
        }
        const wob = reduced || d.parked ? 0 : Math.sin(now / 900 + d.phase) * 0.55;
        if (d.parked) {
          ctx.fillStyle = 'rgba(90,86,76,0.35)';
        } else if (d.speck >= 0) {
          ctx.fillStyle = SPECK_COLORS[d.speck % SPECK_COLORS.length];
          size += hot * 0.7;
        } else {
          ctx.fillStyle = hot > 0.3 ? d.bright : d.color;
        }
        ctx.fillRect(d.x + wob + d.ox, d.y + d.oy, size, size);
      }
    };

    const loop = (now: number) => {
      if (visible && !document.hidden) draw(now);
      else lastNow = 0;
      raf = requestAnimationFrame(loop);
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (reduced) return;
      const r = canvas.getBoundingClientRect();
      const x = ev.clientX - r.left;
      const y = ev.clientY - r.top;
      pointer.tx = x;
      pointer.ty = y;
      if (!pointer.active) { pointer.x = x; pointer.y = y; }
      pointer.active = x >= -40 && x <= r.width + 40 && y >= -40 && y <= r.height + 40;
    };
    const onPointerLeave = () => { pointer.active = false; };

    resize();
    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => { resize(); if (reduced) draw(performance.now()); }, 120);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver((es) => { visible = es[0]?.isIntersecting ?? true; if (!visible) lastNow = 0; }, { threshold: 0.02 });
    io.observe(canvas);
    if (!reduced) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onPointerLeave);
    }
    if (reduced) {
      draw(performance.now());
    } else {
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      ro.disconnect(); io.disconnect();
    };
  }, [texts, holdSeconds, step, glyphScale]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" role="presentation" />;
}
