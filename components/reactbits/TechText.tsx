'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Geist_Mono } from 'next/font/google';

/**
 * TechText — own-code take on the dashed-outline wordmark effect,
 * tuned from Yash's 26 Dec 2026 reference settings: Geist Mono 500,
 * letterSpacing -0.02em, accent #ff5a36, dashLength 2, strokeWidth 1,
 * 32 specks, `assemble` intro over 2.2s.
 *
 * Behaviour, in our own implementation:
 * - Intro ("assemble"): pixel specks fly in from around the heading
 *   and settle onto the letterforms (sampled from a hidden canvas
 *   render of the same text/font), then the solid letters fade in.
 * - Pointer: the letter under the cursor turns into a dashed vector
 *   outline (SVG text stroke, dash 2/2, width 1), framed by a gliding
 *   accent selection frame with a tiny label, with 32 specks blinking
 *   and respawning around it.
 * - Idle: after the intro the frame sweeps slowly from letter to
 *   letter until the pointer takes over.
 * - Reduced motion: no intro, no specks, no idle sweep — the plain
 *   solid heading, exactly as it would render without this effect.
 *
 * Deliberately not included: dragging letters off the baseline.
 * A page heading should stay put for selection, scrolling and touch.
 * Loaded font: Geist Mono is imported here only, so it ships with
 * the route that uses it instead of burdening every page.
 */

const geistMono = Geist_Mono({ subsets: ['latin'], display: 'swap' });

const ACCENT = '#ff5a36';
const DASH_LENGTH = 2;
const DASH_GAP = 2;
const STROKE_WIDTH = 1;
const SPECK_COUNT = 32;
const INTRO_DURATION_MS = 2200;
const LETTER_SPACING = '-0.02em';
const FONT_FAMILY = '"Geist Mono", monospace';

export interface TechTextSegment {
  text: string;
  className?: string;
}

interface TechTextProps {
  segments: TechTextSegment[];
  /** Accessible heading text (the visual spans are decorative). */
  ariaLabel: string;
  className?: string;
}

interface CharInfo {
  char: string;
  segmentClassName?: string;
}

/** Deterministic PRNG so speck fields are stable per seed. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Phase = 'idle' | 'assembling' | 'fading' | 'done';

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

function getReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getServerReducedMotion() {
  return false;
}

export default function TechText({ segments, ariaLabel, className = '' }: TechTextProps) {
  const plainText = useMemo(() => segments.map((s) => s.text).join(''), [segments]);
  const chars = useMemo<CharInfo[]>(() => {
    const out: CharInfo[] = [];
    segments.forEach((seg) => {
      for (const ch of seg.text) out.push({ char: ch, segmentClassName: seg.className });
    });
    return out;
  }, [segments]);
  const nonSpaceIndices = useMemo(
    () => chars.map((c, i) => (c.char.trim() ? i : -1)).filter((i) => i >= 0),
    [chars],
  );

  const wrapperRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const charRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion,
  );
  const initialActive = (() => {
    let idx = 0;
    for (const seg of segments) {
      for (const ch of seg.text) {
        if (ch.trim()) return idx;
        idx++;
      }
    }
    return 0;
  })();
  const [phase, setPhase] = useState<Phase>('idle');
  const [widths, setWidths] = useState<number[]>([]);
  const [box, setBox] = useState({ w: 0, h: 0, fontSize: 30 });
  const [active, setActive] = useState(initialActive);
  const [pointerActive, setPointerActive] = useState(false);

  const measure = useCallback(() => {
    const wrap = wrapperRef.current;
    if (!wrap) return;
    const fontSize = parseFloat(getComputedStyle(wrap).fontSize) || 30;
    const ws = charRefs.current.map((el) => (el ? el.offsetWidth : fontSize * 0.6));
    setWidths(ws);
    setBox({ w: wrap.offsetWidth, h: wrap.offsetHeight, fontSize });
  }, []);

  const offsets = useMemo(() => {
    const arr: number[] = [];
    let x = 0;
    for (const w of widths) {
      arr.push(x);
      x += w;
    }
    return arr;
  }, [widths]);

  const activeIndex = chars.length ? Math.min(active, chars.length - 1) : 0;
  const activeChar = chars[activeIndex];
  const activeLeft = offsets[activeIndex] ?? 0;
  const activeWidth = widths[activeIndex] ?? box.fontSize * 0.6;
  const introDone = phase === 'done' || phase === 'fading';

  // Reduced motion + first measure. In the normal path this also
  // starts the assemble intro once Geist Mono is actually loaded,
  // so the sampled letterforms match what is on screen.
  useEffect(() => {
    if (reduced) {
      const id = requestAnimationFrame(measure);
      return () => cancelAnimationFrame(id);
    }

    let cancelled = false;
    let raf = 0;
    const timers: number[] = [];

    const animateIntro = () => {
      const canvas = canvasRef.current;
      const wrap = wrapperRef.current;
      if (!canvas || !wrap) return;
      const fontSize = parseFloat(getComputedStyle(wrap).fontSize) || 30;
      const W = wrap.offsetWidth;
      const H = wrap.offsetHeight;
      if (!W || !H) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);

      // Sample the letterforms from a hidden render of the same text.
      const sample = document.createElement('canvas');
      sample.width = Math.max(1, Math.round(W));
      sample.height = Math.max(1, Math.round(H));
      const sctx = sample.getContext('2d');
      if (!sctx) return;
      sctx.font = `500 ${fontSize}px ${FONT_FAMILY}`;
      try {
        sctx.letterSpacing = `${-0.02 * fontSize}px`;
      } catch {
        // Older canvas implementations ignore letterSpacing; the
        // specks still land close enough to the glyphs.
      }
      sctx.textBaseline = 'alphabetic';
      sctx.fillStyle = '#000';
      sctx.fillText(plainText, 0, fontSize * 0.8);
      const data = sctx.getImageData(0, 0, sample.width, sample.height).data;
      const points: Array<{ x: number; y: number }> = [];
      const sampleStep = fontSize > 56 ? 4 : 3;
      for (let y = 0; y < sample.height; y += sampleStep) {
        for (let x = 0; x < sample.width; x += sampleStep) {
          if (data[(y * sample.width + x) * 4 + 3] > 120) points.push({ x, y });
        }
      }
      const rand = mulberry32(20261226);
      for (let i = points.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [points[i], points[j]] = [points[j], points[i]];
      }
      const particles = points.slice(0, fontSize > 56 ? 640 : 360).map((p, i, arr) => {
        const ang = rand() * Math.PI * 2;
        const rad = 28 + rand() * 80;
        return {
          sx: p.x + Math.cos(ang) * rad,
          sy: p.y + Math.sin(ang) * rad * 0.5,
          tx: p.x,
          ty: p.y,
          delay: (i / Math.max(1, arr.length)) * INTRO_DURATION_MS * 0.35,
          dur: INTRO_DURATION_MS * 0.65,
          size: 1.5 + rand() * 1.5,
        };
      });

      const startT = performance.now();
      const tick = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startT;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = ACCENT;
        for (const p of particles) {
          const local = elapsed - p.delay;
          if (local < 0) continue;
          const t = Math.min(1, local / p.dur);
          const e = 1 - Math.pow(1 - t, 3);
          ctx.globalAlpha = 0.25 + 0.75 * e;
          ctx.fillRect(p.sx + (p.tx - p.sx) * e, p.sy + (p.ty - p.sy) * e, p.size, p.size);
        }
        ctx.globalAlpha = 1;
        if (elapsed < INTRO_DURATION_MS) {
          raf = requestAnimationFrame(tick);
        } else {
          setPhase('fading');
          timers.push(
            window.setTimeout(() => {
              if (!cancelled) setPhase('done');
            }, 350),
          );
        }
      };
      raf = requestAnimationFrame(tick);
    };

    const start = async () => {
      const loadSize = wrapperRef.current
        ? parseFloat(getComputedStyle(wrapperRef.current).fontSize) || 30
        : 30;
      await document.fonts.load(`500 ${loadSize}px ${FONT_FAMILY}`).catch(() => undefined);
      if (cancelled || !wrapperRef.current) return;
      measure();
      setPhase('assembling');
      requestAnimationFrame(() => {
        if (!cancelled) animateIntro();
      });
    };
    void start();

    const onResize = () => measure();
    window.addEventListener('resize', onResize);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener('resize', onResize);
    };
  }, [measure, plainText, reduced]);

  // Idle sweep: glide the frame from letter to letter until the
  // pointer takes over.
  useEffect(() => {
    if (reduced || pointerActive || phase !== 'done' || nonSpaceIndices.length < 2) return;
    const id = window.setInterval(() => {
      setActive((prev) => {
        const pos = nonSpaceIndices.indexOf(prev);
        return nonSpaceIndices[(pos + 1) % nonSpaceIndices.length] ?? nonSpaceIndices[0];
      });
    }, 1100);
    return () => window.clearInterval(id);
  }, [reduced, pointerActive, phase, nonSpaceIndices]);

  // 32 seeded specks hovering around the active letter; they
  // respawn (re-seed) whenever the frame glides to a new letter.
  const specks = useMemo(() => {
    if (!activeChar) return [];
    const rand = mulberry32(9871 + activeIndex * 131);
    return Array.from({ length: SPECK_COUNT }, (_, i) => ({
      id: i,
      left: activeLeft - 16 + rand() * (activeWidth + 32),
      top: -14 + rand() * (box.fontSize + 28),
      size: (1.5 + rand() * 1.8) * Math.min(1.6, Math.max(1, box.fontSize / 48)),
      delay: rand() * 1.8,
      duration: 1.1 + rand() * 1.3,
    }));
  }, [activeChar, activeIndex, activeLeft, activeWidth, box.fontSize]);

  const solidOpacity = reduced || phase === 'idle' || introDone ? 1 : 0;
  const showFrame = introDone && !reduced && Boolean(activeChar?.char.trim());

  return (
    <span
      ref={wrapperRef}
      className={`${geistMono.className} relative inline-flex ${className}`}
      style={{ fontWeight: 500, letterSpacing: LETTER_SPACING, lineHeight: 1 }}
      onMouseLeave={() => setPointerActive(false)}
    >
      <span className="sr-only">{ariaLabel}</span>
      <span aria-hidden="true" className="relative inline-flex">
        {chars.map((c, i) => {
          const isActive = showFrame && i === activeIndex;
          const w = widths[i];
          return (
            <span
              key={i}
              ref={(el) => {
                charRefs.current[i] = el;
              }}
              className={`relative inline-block whitespace-pre ${c.segmentClassName ?? ''}`}
              style={{
                width: w ? `${w}px` : undefined,
                opacity: isActive ? 0.25 : solidOpacity,
                transition: 'opacity 220ms ease',
              }}
              onMouseEnter={() => {
                if (introDone && !reduced && c.char.trim()) {
                  setActive(i);
                  setPointerActive(true);
                }
              }}
            >
              {c.char}
              {isActive && (
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 overflow-visible"
                  width={activeWidth}
                  height={box.fontSize}
                  viewBox={`0 0 ${activeWidth} ${box.fontSize}`}
                >
                  <text
                    x={0}
                    y={box.fontSize * 0.8}
                    fontSize={box.fontSize}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={STROKE_WIDTH}
                    strokeDasharray={`${DASH_LENGTH} ${DASH_GAP}`}
                  >
                    {c.char}
                  </text>
                </svg>
              )}
            </span>
          );
        })}
      </span>

      {!reduced && phase !== 'done' && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-10"
          style={{
            width: box.w ? `${box.w}px` : '100%',
            height: box.h ? `${box.h}px` : '100%',
            opacity: phase === 'fading' ? 0 : 1,
            transition: 'opacity 320ms ease',
          }}
        />
      )}

      {showFrame && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute z-10"
          style={{
            left: activeLeft,
            top: -5,
            width: activeWidth,
            height: box.fontSize + 10,
            border: `1px solid ${ACCENT}`,
            borderRadius: 4,
            transition: 'left 180ms ease, width 180ms ease',
          }}
        >
          <span
            style={{
              position: 'absolute',
              bottom: -15,
              left: 0,
              color: ACCENT,
              fontSize: Math.min(13, Math.max(9, Math.round(box.fontSize * 0.14))),
              lineHeight: 1,
              whiteSpace: 'nowrap',
            }}
          >
            {`${activeChar?.char} · ${Math.round(box.fontSize)}px`}
          </span>
        </span>
      )}

      {showFrame && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-visible">
          {specks.map((s) => (
            <span
              key={`${activeIndex}-${s.id}`}
              className="techtext-speck"
              style={{
                position: 'absolute',
                left: s.left,
                top: s.top,
                width: s.size,
                height: s.size,
                backgroundColor: ACCENT,
                animationDelay: `${-s.delay}s`,
                animationDuration: `${s.duration}s`,
              }}
            />
          ))}
        </span>
      )}
    </span>
  );
}
