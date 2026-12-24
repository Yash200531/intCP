'use client';

/**
 * HomeField — Tryst-inspired "field" for the intCP homepage hero.
 *
 * Tryst (tryst-iitdelhi.org) builds its depth from layered photographic
 * fields: a parchment layer over a starfield, large illustrated layers
 * sliding past each other on scroll. intCP adapts the *idea* (a deep,
 * living background field) to its own subject: a quiet constellation of
 * problem-nodes that drift, connect to their neighbours, twinkle by
 * depth, react gently to the pointer, and occasionally send a small
 * "insight pulse" along a connection — multiple approaches lighting up
 * between problems.
 *
 * Own canvas code, no library, no images, no Tryst assets. Homepage
 * hero only, behind the existing content. Reversible: remove this
 * component and its import from app/page.tsx and the hero returns to
 * the plain cool-zinc dot field (.hero-mesh).
 *
 * Performance / motion contract:
 * - Node count scales with hero area and is capped (fewer on phones).
 * - Device pixel ratio is capped; small screens render at ~30fps.
 * - Animation pauses when the hero is off-screen or the tab is hidden.
 * - prefers-reduced-motion renders one static frame, never a loop.
 * - Colours come from the site tokens (--ink / --primary), so light
 *   and dark themes both work without a second code path.
 */

import { useEffect, useRef } from 'react';
import styles from './HomeField.module.css';

interface FieldNode {
  x: number; // normalised 0..1
  y: number; // normalised 0..1
  vx: number; // normalised per second, deliberately slow
  vy: number;
  depth: number; // 0.35 far .. 1 near
  radius: number;
  phase: number;
  accent: boolean;
  hub: boolean;
}

interface Pulse {
  a: number;
  b: number;
  start: number;
  dur: number;
}

type Rgb = [number, number, number];

function parseColor(value: string, fallback: Rgb): Rgb {
  const v = value.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const fn = /rgba?\(([^)]+)\)/.exec(v);
  if (fn) {
    const parts = fn[1].split(',').map((p) => Number.parseFloat(p));
    if (parts.length >= 3 && parts.slice(0, 3).every((p) => Number.isFinite(p))) {
      return [parts[0], parts[1], parts[2]];
    }
  }
  return fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export default function HomeField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!parent || !ctx) return;
    const canvasEl = canvas;
    const parentEl = parent;
    const ctx2d = ctx;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const rootStyle = getComputedStyle(document.documentElement);

    let ink: Rgb = parseColor(rootStyle.getPropertyValue('--ink'), [44, 38, 32]);
    let accent: Rgb = parseColor(rootStyle.getPropertyValue('--primary'), [194, 65, 12]);

    let width = 0;
    let height = 0;
    let nodes: FieldNode[] = [];
    let pulses: Pulse[] = [];
    let edges: Array<[number, number]> = [];

    let raf = 0;
    let running = false;
    let inView = true;
    let lastDraw = 0;
    let nextPulseAt = 0;

    const pointer = { active: false, x: 0, y: 0, nx: 0, ny: 0 };
    const smooth = { x: 0, y: 0 };

    const isSmall = () => width < 640;

    function resolveColors() {
      const cs = getComputedStyle(document.documentElement);
      ink = parseColor(cs.getPropertyValue('--ink'), ink);
      accent = parseColor(cs.getPropertyValue('--primary'), accent);
    }

    function targetCount(): number {
      const area = Math.max(1, width * height);
      if (isSmall()) return clamp(Math.round(area / 20000), 16, 30);
      return clamp(Math.round(area / 15000), 26, 72);
    }

    function buildNodes() {
      // Jittered grid (not pure random) so the field covers the whole
      // hero evenly — including behind the headline — every load.
      const count = targetCount();
      const aspect = Math.max(0.4, width / Math.max(1, height));
      const cols = Math.max(2, Math.ceil(Math.sqrt(count * aspect)));
      const rows = Math.max(2, Math.ceil(count / cols));
      nodes = [];
      for (let r = 0; r < rows && nodes.length < count; r++) {
        for (let c = 0; c < cols && nodes.length < count; c++) {
          const depth = 0.35 + Math.random() * 0.65;
          const speed = 0.004 + Math.random() * 0.009;
          const angle = Math.random() * Math.PI * 2;
          nodes.push({
            x: (c + 0.15 + Math.random() * 0.7) / cols,
            y: (r + 0.15 + Math.random() * 0.7) / rows,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed * 0.7,
            depth,
            radius: 1.1 + depth * 1.9,
            phase: Math.random() * Math.PI * 2,
            accent: Math.random() < 0.14,
            hub: Math.random() < 0.09,
          });
        }
      }
      pulses = [];
      edges = [];
    }

    function resize() {
      const rect = parentEl.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = clamp(window.devicePixelRatio || 1, 1, isSmall() ? 1.5 : 1.75);
      canvasEl.width = Math.round(width * dpr);
      canvasEl.height = Math.round(height * dpr);
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildNodes();
      if (reducedMotion.matches) drawFrame(performance.now(), 0, true);
    }

    function drawFrame(now: number, dt: number, isStatic: boolean) {
      if (!width || !height) return;
      ctx2d.clearRect(0, 0, width, height);

      if (!isStatic) {
        for (const n of nodes) {
          n.x += n.vx * dt;
          n.y += n.vy * dt;
          if (n.x < -0.03) n.x = 1.03;
          if (n.x > 1.03) n.x = -0.03;
          if (n.y < -0.03) n.y = 1.03;
          if (n.y > 1.03) n.y = -0.03;
        }
        const ease = 1 - Math.exp(-dt * 3.2);
        const tx = pointer.active ? pointer.nx : 0;
        const ty = pointer.active ? pointer.ny : 0;
        smooth.x += (tx - smooth.x) * ease;
        smooth.y += (ty - smooth.y) * ease;
      }

      const px = nodes.map((n) => ({
        x: n.x * width + smooth.x * n.depth * 12,
        y: n.y * height + smooth.y * n.depth * 8,
      }));

      const threshold = isSmall() ? 140 : 168;
      edges = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = px[i].x - px[j].x;
          const dy = px[i].y - px[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 > threshold * threshold) continue;
          const d = Math.sqrt(d2);
          const a = (1 - d / threshold) * 0.27;
          ctx2d.strokeStyle = `rgba(${ink[0]},${ink[1]},${ink[2]},${a.toFixed(3)})`;
          ctx2d.lineWidth = 1;
          ctx2d.beginPath();
          ctx2d.moveTo(px[i].x, px[i].y);
          ctx2d.lineTo(px[j].x, px[j].y);
          ctx2d.stroke();
          if (edges.length < 240) edges.push([i, j]);
        }
      }

      if (!isStatic && pointer.active) {
        for (let i = 0; i < nodes.length; i++) {
          const dx = px[i].x - pointer.x;
          const dy = px[i].y - pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < 180) {
            const a = (1 - d / 180) * 0.3;
            ctx2d.strokeStyle = `rgba(${accent[0]},${accent[1]},${accent[2]},${a.toFixed(3)})`;
            ctx2d.lineWidth = 1;
            ctx2d.beginPath();
            ctx2d.moveTo(px[i].x, px[i].y);
            ctx2d.lineTo(pointer.x, pointer.y);
            ctx2d.stroke();
          }
        }
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const p = px[i];
        if (n.hub) {
          const glow = ctx2d.createRadialGradient(p.x, p.y, 0, p.x, p.y, 30);
          glow.addColorStop(0, `rgba(${accent[0]},${accent[1]},${accent[2]},0.07)`);
          glow.addColorStop(1, `rgba(${accent[0]},${accent[1]},${accent[2]},0)`);
          ctx2d.fillStyle = glow;
          ctx2d.beginPath();
          ctx2d.arc(p.x, p.y, 30, 0, Math.PI * 2);
          ctx2d.fill();
          const ringR = n.radius * (3.2 + Math.sin(now / 1600 + n.phase) * 0.7);
          ctx2d.strokeStyle = `rgba(${ink[0]},${ink[1]},${ink[2]},0.18)`;
          ctx2d.lineWidth = 1;
          ctx2d.beginPath();
          ctx2d.arc(p.x, p.y, ringR, 0, Math.PI * 2);
          ctx2d.stroke();
        }
        const twinkle = isStatic ? 0.62 : 0.55 + 0.35 * Math.sin(now / 1400 + n.phase);
        const alpha = clamp(twinkle * (0.5 + n.depth * 0.6), 0.1, 0.95);
        const [r, g, b] = n.accent ? accent : ink;
        ctx2d.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
        ctx2d.beginPath();
        ctx2d.arc(p.x, p.y, n.accent ? n.radius * 1.25 : n.radius, 0, Math.PI * 2);
        ctx2d.fill();
      }

      if (!isStatic) {
        if (now >= nextPulseAt && edges.length > 0) {
          const [a, b] = edges[Math.floor(Math.random() * edges.length)];
          pulses.push({ a, b, start: now, dur: 650 });
          nextPulseAt = now + 2200 + Math.random() * 1800;
        }
        pulses = pulses.filter((pulse) => now - pulse.start < pulse.dur);
        for (const pulse of pulses) {
          const t = (now - pulse.start) / pulse.dur;
          const aPt = px[pulse.a];
          const bPt = px[pulse.b];
          if (!aPt || !bPt) continue;
          const x = aPt.x + (bPt.x - aPt.x) * t;
          const y = aPt.y + (bPt.y - aPt.y) * t;
          const fade = Math.sin(Math.PI * clamp(t, 0, 1));
          ctx2d.fillStyle = `rgba(${accent[0]},${accent[1]},${accent[2]},${(0.16 * fade).toFixed(3)})`;
          ctx2d.beginPath();
          ctx2d.arc(x, y, 6, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.fillStyle = `rgba(${accent[0]},${accent[1]},${accent[2]},${(0.9 * fade).toFixed(3)})`;
          ctx2d.beginPath();
          ctx2d.arc(x, y, 2, 0, Math.PI * 2);
          ctx2d.fill();
        }
      }
    }

    function loop(now: number) {
      raf = 0;
      if (!running) return;
      const minInterval = isSmall() ? 1000 / 30 : 0;
      if (now - lastDraw >= minInterval) {
        const dt = clamp((now - lastDraw) / 1000, 0, 0.05);
        lastDraw = now;
        drawFrame(now, dt || 0.016, false);
      }
      raf = requestAnimationFrame(loop);
    }

    function start() {
      if (running || reducedMotion.matches || document.hidden || !inView) return;
      running = true;
      lastDraw = performance.now();
      raf = requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function onPointerMove(e: PointerEvent) {
      if (e.pointerType === 'touch') return;
      const rect = parentEl.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      pointer.active = true;
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.nx = clamp((pointer.x / rect.width) * 2 - 1, -1, 1);
      pointer.ny = clamp((pointer.y / rect.height) * 2 - 1, -1, 1);
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function onVisibility() {
      if (document.hidden) stop();
      else start();
    }

    function onReducedChange() {
      if (reducedMotion.matches) {
        stop();
        drawFrame(performance.now(), 0, true);
      } else {
        start();
      }
    }

    resolveColors();
    resize();

    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(parentEl);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        if (inView) start();
        else stop();
      },
      { rootMargin: '120px 0px' },
    );
    io.observe(parentEl);

    const themeObserver = new MutationObserver(() => {
      resolveColors();
      if (reducedMotion.matches) drawFrame(performance.now(), 0, true);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    parentEl.addEventListener('pointermove', onPointerMove);
    parentEl.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    reducedMotion.addEventListener('change', onReducedChange);

    if (!reducedMotion.matches) start();

    return () => {
      stop();
      resizeObserver.disconnect();
      io.disconnect();
      themeObserver.disconnect();
      parentEl.removeEventListener('pointermove', onPointerMove);
      parentEl.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      reducedMotion.removeEventListener('change', onReducedChange);
    };
  }, []);

  return (
    <div className={styles.field} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}
