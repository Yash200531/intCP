'use client';

/**
 * HomeField — whole-homepage "thought field" (concept v2).
 *
 * v1 was a hero-only constellation; Yash rejected that as too little.
 * v2 makes one fixed canvas the whole homepage concept: the reader
 * travels through layered problem-nodes from hero to finale, adapted
 * from the layered-field idea at tryst-iitdelhi.org (illustrated layers
 * sliding past each other on scroll) — own code, no Tryst assets.
 *
 * Sources actually used for this rebuild (25 Dec 2026):
 * - nexus-skills design-scroll-storytelling SKILL.md: depth plan
 *   (far/mid/near speeds), min 3 layers, decorative = aria-hidden,
 *   transform/opacity only, less complexity on mobile.
 * - najeebafridi/ui-craft immersive-web SKILL.md: content first (real
 *   text above the field), full / reduced-motion / no-canvas states,
 *   one signature moment, never take the scroll, DPR budgets.
 * - nexu-io/open-design scroll-animations.md: scroll position is the
 *   clock for scrubbed motion; parallax decorative only; ≤~15%
 *   differential for DOM layers; no scroll hijacking.
 * - Layered starfield patterns (ui.zyeon.ai docs; thomasdelamort
 *   portfolio Starfield.tsx): depth ramp, node caps, deterministic
 *   seed, slow nebula layer, pointer in a ref, width-keyed resize.
 * Rejected after review: GSAP-pinned starfield templates (pin +
 * ~1000 stars) — too heavy and too trapping for a phone on an
 * Oracle VM; only their scroll-accelerates-pulses idea is kept.
 *
 * v3 (25 Dec 2026): punchier homepage palette — stronger edges/
 * nebulae plus a teal secondary node family from --home-accent-2
 * (scoped on [data-home-journey] in HomeJourney.module.css). Caps,
 * DPR and motion contracts are unchanged.
 *
 * Contract: caps ≤84 nodes desktop / ≤36 phone, DPR ≤1.75 / ≤1.5,
 * ~30fps on small screens, paused when tab hidden, one static frame
 * under prefers-reduced-motion, colours from --ink/--primary tokens.
 * Also writes --journey (0..1) on the homepage wrapper for the DOM
 * parallax layers and progress rail (transform-only CSS consumers).
 * Reversible: remove this component from app/page.tsx — the old
 * stacked homepage returns with its dot field.
 */

import { useEffect, useRef } from 'react';
import styles from './HomeField.module.css';

interface FieldNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  depth: number;
  scrollFactor: number;
  radius: number;
  phase: number;
  accent: boolean;
  secondary: boolean;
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

/** Deterministic 0..1 from an index — same sky on every resize/load. */
function seeded(index: number, salt: number): number {
  const x = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function wrap(value: number, span: number): number {
  return ((value % span) + span) % span;
}

const NEBULAE = [
  { x: 0.14, y: 0.15, r: 0.55, accent: false, alpha: 0.07, speed: 0.04 },
  { x: 0.86, y: 0.85, r: 0.6, accent: true, alpha: 0.065, speed: 0.045 },
  { x: 0.3, y: 1.7, r: 0.5, accent: false, alpha: 0.06, speed: 0.04 },
  { x: 0.78, y: 2.45, r: 0.55, accent: false, alpha: 0.07, speed: 0.05 },
] as const;

export default function HomeField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    const canvasEl = canvas;
    const ctx2d = ctx;
    const journeyEl = canvasEl.closest('[data-home-journey]') as HTMLElement | null;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarsePointer = window.matchMedia('(pointer: coarse)');

    let ink: Rgb = parseColor(getComputedStyle(document.documentElement).getPropertyValue('--ink'), [44, 38, 32]);
    let accent: Rgb = parseColor(getComputedStyle(document.documentElement).getPropertyValue('--primary'), [194, 65, 12]);
    let accent2: Rgb = parseColor(
      getComputedStyle(journeyEl ?? document.documentElement).getPropertyValue('--home-accent-2'),
      [15, 118, 110],
    );

    let width = 0;
    let height = 0;
    let nodes: FieldNode[] = [];
    let pulses: Pulse[] = [];
    let edges: Array<[number, number]> = [];
    let docSpan = 1;

    let raf = 0;
    let running = false;
    let lastDraw = 0;
    let nextPulseAt = 0;
    let lastJourney = -1;

    // Perf (v4): nebula gradients and hub glows are cached as sprites
    // keyed by size+colour, rebuilt only on resize/theme change —
    // previously up to a dozen radial gradients were allocated and
    // filled over large areas on every frame. Positions/alpha are
    // identical; only the rasterization is reused.
    let nebulaSprites: HTMLCanvasElement[] = [];
    let nebulaSpriteKey = '';
    let glowSprite: HTMLCanvasElement | null = null;
    let glowSpriteKey = '';
    const pxCache: Array<{ x: number; y: number }> = [];

    function makeGlowSprite(size: number, rgb: Rgb, alpha: number): HTMLCanvasElement {
      const c = document.createElement('canvas');
      const dim = Math.max(2, Math.round(size));
      c.width = dim;
      c.height = dim;
      const g = c.getContext('2d');
      if (g) {
        const half = dim / 2;
        const grad = g.createRadialGradient(half, half, 0, half, half, half);
        grad.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`);
        grad.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
        g.fillStyle = grad;
        g.fillRect(0, 0, dim, dim);
      }
      return c;
    }

    function ensureSprites(maxDim: number) {
      const key = `${width}x${height}|${ink}|${accent}`;
      if (key !== nebulaSpriteKey) {
        nebulaSpriteKey = key;
        nebulaSprites = NEBULAE.map((neb) => {
          const r = neb.r * maxDim;
          const rgb = neb.accent ? accent : ink;
          // Cap sprite resolution: these are ultra-soft gradients, so
          // a <=768px sprite scaled up is visually identical.
          return makeGlowSprite(Math.min(768, r * 2), rgb, neb.alpha);
        });
      }
      const glowKey = `${accent}`;
      if (glowKey !== glowSpriteKey) {
        glowSpriteKey = glowKey;
        glowSprite = makeGlowSprite(60, accent, 0.1);
      }
    }

    const pointer = { active: false, nx: 0, ny: 0 };
    const smooth = { x: 0, y: 0, scroll: window.scrollY };

    const isSmall = () => width < 640;

    function resolveColors() {
      const cs = getComputedStyle(document.documentElement);
      ink = parseColor(cs.getPropertyValue('--ink'), ink);
      accent = parseColor(cs.getPropertyValue('--primary'), accent);
      accent2 = parseColor(
        getComputedStyle(journeyEl ?? document.documentElement).getPropertyValue('--home-accent-2'),
        accent2,
      );
    }

    function targetCount(): number {
      const area = Math.max(1, width * height);
      if (isSmall()) return clamp(Math.round(area / 26000), 16, 36);
      return clamp(Math.round(area / 16000), 30, 84);
    }

    function buildNodes() {
      const count = targetCount();
      const aspect = Math.max(0.4, width / Math.max(1, height));
      const cols = Math.max(2, Math.ceil(Math.sqrt(count * aspect)));
      const rows = Math.max(2, Math.ceil(count / cols));
      nodes = [];
      let i = 0;
      for (let r = 0; r < rows && nodes.length < count; r++) {
        for (let c = 0; c < cols && nodes.length < count; c++) {
          const depth = 0.2 + seeded(i, 1) * 0.8;
          const angle = seeded(i, 2) * Math.PI * 2;
          const speed = 0.003 + seeded(i, 3) * 0.008;
          nodes.push({
            x: (c + 0.15 + seeded(i, 4) * 0.7) / cols,
            y: (r + 0.15 + seeded(i, 5) * 0.7) / rows,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed * 0.7,
            depth,
            // Far layer 0.06x .. near 0.28x of scroll distance (decorative canvas only).
            scrollFactor: 0.06 + depth * 0.22,
            radius: 0.9 + depth * 2.1,
            phase: seeded(i, 6) * Math.PI * 2,
            accent: seeded(i, 7) < 0.14,
            secondary: seeded(i, 9) < 0.1,
            hub: seeded(i, 8) < 0.09,
          });
          i += 1;
        }
      }
      pulses = [];
      edges = [];
    }

    function measureDoc() {
      const doc = document.documentElement;
      docSpan = Math.max(1, doc.scrollHeight - window.innerHeight);
    }

    function resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const widthChanged = Math.abs(w - width) > 2;
      width = Math.max(1, w);
      height = Math.max(1, h);
      const dpr = clamp(window.devicePixelRatio || 1, 1, isSmall() ? 1.5 : 1.75);
      canvasEl.width = Math.round(width * dpr);
      canvasEl.height = Math.round(height * dpr);
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      measureDoc();
      if (widthChanged) buildNodes();
      if (reducedMotion.matches) drawFrame(performance.now(), 0, true);
    }

    function screenPos(n: FieldNode) {
      const spanX = width + 80;
      const spanY = height + 80;
      const x = wrap(n.x * width - smooth.x * n.depth * 14, spanX) - 40;
      const y = wrap(n.y * height - smooth.scroll * n.scrollFactor - smooth.y * n.depth * 10, spanY) - 40;
      return { x, y };
    }

    function drawNebulae() {
      const span = height * 3;
      const maxDim = Math.max(width, height);
      ensureSprites(maxDim);
      for (let i = 0; i < NEBULAE.length; i++) {
        const neb = NEBULAE[i];
        const y = wrap(neb.y * height - smooth.scroll * neb.speed, span) - height * 0.5;
        const x = neb.x * width - smooth.x * 8;
        const r = neb.r * maxDim;
        if (y + r < 0 || y - r > height) continue;
        const sprite = nebulaSprites[i];
        if (sprite) ctx2d.drawImage(sprite, x - r, y - r, r * 2, r * 2);
      }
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
        // Scrubbed: scroll position is the clock, eased only to smooth
        // trackpad steps. No duration/easing curve on the mapping itself.
        smooth.scroll += (window.scrollY - smooth.scroll) * Math.min(1, dt * 10);
        if (journeyEl) {
          const progress = clamp(window.scrollY / docSpan, 0, 1);
          if (Math.abs(progress - lastJourney) > 0.0008) {
            lastJourney = progress;
            journeyEl.style.setProperty('--journey', progress.toFixed(4));
          }
        }
      }

      drawNebulae();
      const px = pxCache;
      if (px.length !== nodes.length) {
        px.length = 0;
        for (let i = 0; i < nodes.length; i++) px.push({ x: 0, y: 0 });
      }
      for (let i = 0; i < nodes.length; i++) {
        const p = screenPos(nodes[i]);
        px[i].x = p.x;
        px[i].y = p.y;
      }
      const threshold = isSmall() ? 132 : 168;
      edges = [];
      // Perf (v4): batch edge strokes into 0.02-alpha buckets, one
      // Path2D stroke per bucket instead of one beginPath/stroke —
      // and the associated style change — per edge per frame.
      const buckets: Array<Path2D | null> = new Array(18).fill(null);
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = px[i].x - px[j].x;
          const dy = px[i].y - px[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 > threshold * threshold) continue;
          const d = Math.sqrt(d2);
          const a = (1 - d / threshold) * 0.34;
          const q = Math.max(1, Math.min(17, Math.round(a / 0.02)));
          let path = buckets[q];
          if (!path) {
            path = new Path2D();
            buckets[q] = path;
          }
          path.moveTo(px[i].x, px[i].y);
          path.lineTo(px[j].x, px[j].y);
          if (edges.length < 220) edges.push([i, j]);
        }
      }
      ctx2d.lineWidth = 1;
      for (let q = 1; q < buckets.length; q++) {
        const path = buckets[q];
        if (!path) continue;
        ctx2d.strokeStyle = `rgba(${ink[0]},${ink[1]},${ink[2]},${(q * 0.02).toFixed(2)})`;
        ctx2d.stroke(path);
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const p = px[i];
        if (n.hub) {
          if (glowSprite) ctx2d.drawImage(glowSprite, p.x - 30, p.y - 30, 60, 60);
          const ringR = n.radius * (3.2 + Math.sin(now / 1600 + n.phase) * 0.7);
          ctx2d.strokeStyle = `rgba(${ink[0]},${ink[1]},${ink[2]},0.17)`;
          ctx2d.lineWidth = 1;
          ctx2d.beginPath();
          ctx2d.arc(p.x, p.y, ringR, 0, Math.PI * 2);
          ctx2d.stroke();
        }
        const twinkle = isStatic ? 0.62 : 0.55 + 0.35 * Math.sin(now / 1400 + n.phase);
        const alpha = clamp(twinkle * (0.52 + n.depth * 0.62), 0.12, 0.95);
        const [r, g, b] = n.accent ? accent : n.secondary ? accent2 : ink;
        ctx2d.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
        ctx2d.beginPath();
        ctx2d.arc(p.x, p.y, n.accent ? n.radius * 1.25 : n.radius, 0, Math.PI * 2);
        ctx2d.fill();
      }

      if (!isStatic) {
        if (now >= nextPulseAt && edges.length > 0) {
          const [a, b] = edges[Math.floor(seeded(edges.length + Math.floor(now), 9) * edges.length) % edges.length];
          pulses.push({ a, b, start: now, dur: 650 });
          nextPulseAt = now + 2200 + seeded(Math.floor(now), 10) * 1800;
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
      if (running || reducedMotion.matches || document.hidden) return;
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
      if (e.pointerType === 'touch' || coarsePointer.matches) return;
      pointer.active = true;
      pointer.nx = clamp((e.clientX / Math.max(1, width)) * 2 - 1, -1, 1);
      pointer.ny = clamp((e.clientY / Math.max(1, height)) * 2 - 1, -1, 1);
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
        smooth.scroll = window.scrollY;
        drawFrame(performance.now(), 0, true);
      } else {
        start();
      }
    }

    // Perf (v4): resize can fire in bursts (window drags, mobile URL
    // bar) and resize() reallocates the canvas + reads scrollHeight;
    // coalesce bursts into one rAF-aligned call.
    let resizeRaf = 0;
    function onResize() {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        resize();
      });
    }

    resolveColors();
    resize();
    if (journeyEl) journeyEl.style.setProperty('--journey', '0');

    const themeObserver = new MutationObserver(() => {
      resolveColors();
      if (reducedMotion.matches) drawFrame(performance.now(), 0, true);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    reducedMotion.addEventListener('change', onReducedChange);

    if (!reducedMotion.matches) start();

    return () => {
      stop();
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      themeObserver.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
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
