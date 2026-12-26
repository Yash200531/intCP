'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Roboto_Flex } from 'next/font/google';
import styles from './TextPressure.module.css';

/**
 * TextPressure - own-code pointer-pressure heading, after the general
 * feel of the provided reference settings (no reference code reused):
 * radius 0.4, smoothing 0.3, heat preset, pressure colour #ff5a1f,
 * flex off, italic off, idle pulse on.
 *
 * Behaviour, in our own implementation:
 * - Each letter is its own span. Letters near the pointer swell:
 *   the variable font's weight and width axes rise with proximity
 *   (radius = 0.4 of the heading width) and the letter blends
 *   toward the heat pressure colour. Smoothing 0.3 makes letters
 *   glide toward their target pressure instead of snapping.
 * - Idle (no pointer on the heading): a gentle pulse breathes
 *   through the letters so the heading still feels alive at rest.
 * - Pointer and touch both drive it (pointermove/down), so it is
 *   not a hover-only effect on phones. Vertical page scroll is
 *   untouched (touch-action: pan-y in the CSS module).
 * - Flex off: letters keep their natural spacing, never spread
 *   across the container. Italic off: the slant axis is never
 *   varied. If the loaded font has no variable axes, weight still
 *   steps through static instances and colour still blends, so
 *   the heading degrades to a normal solid heading.
 * - Screen readers get the real text once; the per-letter visuals
 *   are aria-hidden. Reduced motion: plain static text, no pulse,
 *   no pointer tracking.
 *
 * Loaded font: Roboto Flex (variable, wdth + opsz axes) is imported
 * here only, so it ships with the route that uses it.
 */

const robotoFlex = Roboto_Flex({
  subsets: ['latin'],
  weight: 'variable',
  axes: ['opsz', 'wdth'],
  display: 'swap',
  preload: false,
});

const RADIUS_FRACTION = 0.4;
const SMOOTHING = 0.3;
// Frame-rate independent glide factor derived from smoothing:
// 0 would be instant, 1 would never arrive.
const GLIDE = Math.min(0.65, Math.max(0.08, (1 - SMOOTHING) * 0.75));
const PRESSURE_RGB: [number, number, number] = [0xff, 0x5a, 0x1f];
const BASE_WEIGHT = 540;
const PRESSURE_WEIGHT = 1000;
const BASE_WIDTH = 100;
const PRESSURE_WIDTH = 132;
const PULSE_SPEED_MS = 0.0022;

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
function subscribeReduced(callback: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}
function getReducedSnapshot() {
  return window.matchMedia(REDUCED_QUERY).matches;
}
function getReducedServerSnapshot() {
  return false;
}

function parseRgb(value: string): [number, number, number] | null {
  const match = value.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

interface TextPressureProps {
  text: string;
  className?: string;
}

export default function TextPressure({ text, className }: TextPressureProps) {
  const reduced = useSyncExternalStore(
    subscribeReduced,
    getReducedSnapshot,
    getReducedServerSnapshot,
  );
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const charRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const pointerRef = useRef({ active: false, clientX: 0 });

  useEffect(() => {
    if (reduced) return;
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const chars = text.split('');
    const pressures = chars.map(() => 0);
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(1, now - last));
      last = now;
      const rect = wrapper.getBoundingClientRect();
      const width = rect.width;
      const radiusPx = Math.max(40, width * RADIUS_FRACTION);
      const pointer = pointerRef.current;
      const pointerX = pointer.active ? pointer.clientX - rect.left : 0;
      const alpha = Math.min(0.85, 1 - Math.pow(1 - GLIDE, dt / 16.7));
      const baseRgb = parseRgb(window.getComputedStyle(wrapper).color);

      chars.forEach((_, index) => {
        const el = charRefs.current[index];
        if (!el) return;
        let target: number;
        if (pointer.active) {
          const centre = el.offsetLeft + el.offsetWidth / 2;
          const distance = Math.abs(pointerX - centre);
          target = Math.max(0, Math.min(1, 1 - distance / radiusPx));
          target = target * target * (3 - 2 * target);
        } else {
          const wave = 0.5 + 0.5 * Math.sin(now * PULSE_SPEED_MS - index * 0.55);
          target = 0.08 + wave * 0.3;
        }
        const current = pressures[index] + (target - pressures[index]) * alpha;
        pressures[index] = current;

        const weight = BASE_WEIGHT + current * (PRESSURE_WEIGHT - BASE_WEIGHT);
        const wdth = BASE_WIDTH + current * (PRESSURE_WIDTH - BASE_WIDTH);
        el.style.fontVariationSettings = `'wdth' ${wdth.toFixed(1)}, 'wght' ${Math.round(weight)}`;
        el.style.fontWeight = String(Math.round(weight));
        el.style.transform =
          current > 0.01 ? `scaleY(${(1 + current * 0.055).toFixed(3)})` : '';
        if (baseRgb) {
          const blend = current * 0.85;
          const r = Math.round(baseRgb[0] + (PRESSURE_RGB[0] - baseRgb[0]) * blend);
          const g = Math.round(baseRgb[1] + (PRESSURE_RGB[1] - baseRgb[1]) * blend);
          const b = Math.round(baseRgb[2] + (PRESSURE_RGB[2] - baseRgb[2]) * blend);
          el.style.color = `rgb(${r}, ${g}, ${b})`;
        }
        el.dataset.pressure = current.toFixed(2);
      });

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [reduced, text]);

  if (reduced) {
    return <span className={`${robotoFlex.className}${className ? ` ${className}` : ''}`}>{text}</span>;
  }

  const setPointer = (clientX: number) => {
    pointerRef.current = { active: true, clientX };
  };
  const clearPointer = () => {
    pointerRef.current = { active: false, clientX: 0 };
  };

  return (
    <span
      ref={wrapperRef}
      className={`${robotoFlex.className} ${styles.root}${className ? ` ${className}` : ''}`}
      onPointerEnter={(event) => setPointer(event.clientX)}
      onPointerMove={(event) => setPointer(event.clientX)}
      onPointerDown={(event) => setPointer(event.clientX)}
      onPointerUp={(event) => {
        if (event.pointerType === 'touch' || event.pointerType === 'pen') clearPointer();
      }}
      onPointerLeave={clearPointer}
      onPointerCancel={clearPointer}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className={styles.visual}>
        {text.split('').map((char, index) => (
          <span
            key={index}
            ref={(el) => {
              charRefs.current[index] = el;
            }}
            className={styles.char}
          >
            {char === ' ' ? ' ' : char}
          </span>
        ))}
      </span>
    </span>
  );
}
