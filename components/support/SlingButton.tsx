'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUp, Loader2 } from 'lucide-react';
import styles from './SlingButton.module.css';

/**
 * SlingButton — own-code take on Yash's Sling Button reference (a send
 * button you pull back like a slingshot and release to fire). No
 * reference code or assets are copied. The pad (the arrow circle)
 * follows the pointer with resistance; pulling it past the load point
 * arms the shot, releasing fires it with a small particle burst, and
 * releasing early snaps it home. A plain tap/click, Enter or Space
 * fires too. Colours come from the intCP primary tokens so it blends
 * into light and dark mode. Reduced motion makes it a plain button:
 * no pull travel and no particles, the fire still happens on click.
 */

const MAX_PULL = 72;
const ARM_AT = 44;

interface Particle {
  dx: number;
  dy: number;
  size: number;
  delay: number;
}

export interface SlingButtonProps {
  /** Fire handler: a loaded release, a tap, or Enter/Space. */
  onFire: () => void;
  /** Accessible name. Required when no visible label is rendered. */
  ariaLabel: string;
  /** Visible text beside the pad (omit for an icon-only send pad). */
  label?: string;
  disabled?: boolean;
  /** In-flight send: spinner pad, aria-busy, further fires refused. */
  busy?: boolean;
  /** Keyboard shortcut hint for assistive tech (e.g. "Control+Enter"). */
  ariaKeyShortcuts?: string;
  className?: string;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduced;
}

export default function SlingButton({ onFire, ariaLabel, label, disabled, busy, ariaKeyShortcuts, className }: SlingButtonProps) {
  const reduced = usePrefersReducedMotion();
  const [pull, setPull] = useState(0);
  const [launched, setLaunched] = useState(false);
  const [particles, setParticles] = useState<Particle[] | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; id: number } | null>(null);
  const firedByDragRef = useRef(false);
  const releaseTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (releaseTimerRef.current) window.clearTimeout(releaseTimerRef.current);
  }, []);

  const fire = useCallback(() => {
    if (busy) return;
    if (!reduced) {
      const burst: Particle[] = Array.from({ length: 12 }, () => {
        const angle = (-60 + Math.random() * 120) * (Math.PI / 180); // cone to the right
        const dist = 34 + Math.random() * 44;
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          size: 3 + Math.random() * 4,
          delay: Math.random() * 60,
        };
      });
      setParticles(burst);
      setLaunched(true);
      window.setTimeout(() => setParticles(null), 560);
      window.setTimeout(() => setLaunched(false), 240);
    }
    onFire();
  }, [onFire, reduced, busy]);

  function handlePointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    if (disabled || busy || reduced || event.button !== 0) return;
    firedByDragRef.current = false;
    dragRef.current = { startX: event.clientX, startY: event.clientY, id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId || reduced) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    // Pull along the dominant axis, resisted past the load point.
    const raw = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
    const clamped = Math.max(-MAX_PULL, Math.min(MAX_PULL, raw));
    const resisted = Math.abs(clamped) > ARM_AT
      ? Math.sign(clamped) * (ARM_AT + (Math.abs(clamped) - ARM_AT) * 0.45)
      : clamped;
    setPull(resisted);
  }

  function endPull(event: React.PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    const wasArmed = Math.abs(pull) >= ARM_AT;
    setPull(0);
    if (wasArmed) {
      firedByDragRef.current = true;
      fire();
      // Swallow the click that follows this pointer-up release.
      releaseTimerRef.current = window.setTimeout(() => {
        firedByDragRef.current = false;
      }, 350);
    }
  }

  function handleClick() {
    if (disabled || busy || firedByDragRef.current) return;
    fire();
  }

  const armed = Math.abs(pull) >= ARM_AT;
  const padStyle: CSSProperties = reduced
    ? {}
    : {
        transform: launched
          ? 'translateX(26px) scale(0.92)'
          : pull
            ? `translateX(${pull * 0.55}px) translateY(${pull * 0.18}px)`
            : undefined,
      };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-busy={busy || undefined}
      aria-keyshortcuts={ariaKeyShortcuts}
      data-busy={busy || undefined}
      disabled={disabled}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endPull}
      onPointerCancel={endPull}
      className={`${styles.root} ${label ? styles.labeled : styles.iconOnly} ${className ?? ''}`}
      data-armed={armed || undefined}
    >
      {label ? <span className={styles.label}>{label}</span> : null}
      <span className={styles.pad} style={padStyle} aria-hidden="true">
        {busy ? (
          <Loader2 className={`${styles.padIcon} ${styles.spinner}`} strokeWidth={2.4} />
        ) : (
          <ArrowUp className={styles.padIcon} strokeWidth={2.4} />
        )}
      </span>
      {particles ? (
        <span className={styles.burst} aria-hidden="true">
          {particles.map((p, i) => (
            <span
              key={i}
              className={styles.particle}
              style={
                {
                  width: p.size,
                  height: p.size,
                  animationDelay: `${p.delay}ms`,
                  '--dx': `${p.dx}px`,
                  '--dy': `${p.dy}px`,
                } as CSSProperties
              }
            />
          ))}
        </span>
      ) : null}
    </button>
  );
}
