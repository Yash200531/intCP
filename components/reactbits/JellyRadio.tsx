'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './JellyRadio.module.css';

export interface JellyRadioOption {
  label: string;
  value: string;
}

interface JellyRadioProps {
  /** Shared native radio name for this group (arrow-key navigation). */
  name: string;
  /** Accessible name of the group. */
  label: string;
  options: readonly JellyRadioOption[];
  value: string;
  onChange: (value: string) => void;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

/**
 * Jelly radio group (own-code interpretation of the reference feel):
 * real radio inputs in a wrapping chip row. The chosen chip swells
 * wide-before-tall with a jelly squash (see JellyRadio.module.css)
 * while its immediate neighbours barge a few pixels outward and give
 * up a little size, staggered by distance from the selection. All
 * motion is a short transform transition, so the row never reflows.
 *
 * Semantics stay native: same-name radios give one tab stop per group,
 * arrow-key movement/selection, and screen-reader radio behaviour
 * for free. Under prefers-reduced-motion the swell and the animation
 * are dropped entirely (plain checked styling remains).
 */
export default function JellyRadio({ name, label, options, value, onChange }: JellyRadioProps) {
  const reducedMotion = usePrefersReducedMotion();
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));

  // The jelly squash should play on selection changes, not on mount:
  // remember the first value as the baseline, then flag later changes.
  const baselineRef = useRef<string | null>(null);
  const [jellyValue, setJellyValue] = useState<string | null>(null);
  useEffect(() => {
    if (baselineRef.current === null) {
      baselineRef.current = value;
      return;
    }
    setJellyValue(value);
  }, [value]);

  function transformFor(index: number): string | undefined {
    if (reducedMotion) return undefined;
    const distance = index - selectedIndex;
    if (distance === 0) return 'scale(1.14, 0.94)';
    const sign = distance > 0 ? 1 : -1;
    if (Math.abs(distance) === 1) return `translateX(${sign * 6}px) scale(0.95)`;
    if (Math.abs(distance) === 2) return `translateX(${sign * 3}px) scale(0.97)`;
    return undefined;
  }

  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-2">
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <label key={option.value || '__all'} className="inline-flex cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={selected}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              style={{
                transform: transformFor(index),
                transitionDelay: reducedMotion
                  ? undefined
                  : `${Math.min(Math.abs(index - selectedIndex), 2) * 22}ms`,
              }}
              className={`inline-flex items-center rounded-[18px] border px-3 py-1.5 text-sm transition-[transform,background-color,color,border-color] duration-[420ms] ease-[cubic-bezier(0.34,1.45,0.64,1)] motion-reduce:transition-none peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-primary/50 ${
                selected
                  ? `${jellyValue === option.value ? styles.selected : ''} border-primary bg-primary text-white`
                  : 'border-hairline bg-canvas-parchment text-ink-muted-80 hover:border-primary/50 hover:text-ink'
              }`}
            >
              {option.label}
            </span>
          </label>
        );
      })}
    </div>
  );
}
