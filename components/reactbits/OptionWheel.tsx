'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import styles from './OptionWheel.module.css';

/**
 * OptionWheel — own-code curved option picker for the Collections
 * finder, after the general feel of a wheel that spins with
 * scroll, drag or arrow keys and tilts items away from the centre
 * (no reference code or assets reused):
 *
 * - Items sit on a gentle curve around the centre row: the further
 *   from the middle, the more they tilt away (rotateX), bow
 *   sideways, shrink, fade and blur.
 * - Mouse wheel over the wheel, mouse/pen drag, arrow keys and
 *   clicking/tapping an item all move it. Touch keeps the native
 *   page scroll (`touch-action: pan-y`) so the page is never
 *   trapped — on touch you tap an item to jump.
 * - Motion is smoothed toward the target. When the wheel settles
 *   on an item after a deliberate interaction, it jumps to that
 *   item's page section (`#<id>`, the existing collection anchors).
 *   The initial mount selection never jumps.
 * - Keyboard: the wheel is one tab stop (`listbox` +
 *   `aria-activedescendant`), arrows/Home/End move it, and the
 *   settled choice is announced via a polite live region.
 * - Reduced motion: no wheel at all — a plain list of anchor
 *   links to the same sections.
 * - No sound, no loop (it stops at the first/last item).
 */

export interface OptionWheelItem {
  id: string;
  label: string;
  count?: number;
}

interface OptionWheelProps {
  items: OptionWheelItem[];
  /** Visible eyebrow line above the wheel. */
  title?: string;
  /** Small hint line under the eyebrow. */
  hint?: string;
  ariaLabel?: string;
  defaultSelected?: number;
}

const TILT_DEG = 6;
const CURVE_PX = 10;
const SHOW_WINDOW = 3.2;
const SETTLE_MS = 450;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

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

export default function OptionWheel({
  items,
  title,
  hint,
  ariaLabel = 'Collection picker',
  defaultSelected = 0,
}: OptionWheelProps) {
  const reduced = useSyncExternalStore(
    subscribeReduced,
    getReducedSnapshot,
    getReducedServerSnapshot,
  );
  const [pos, setPos] = useState(defaultSelected);
  const [settledIndex, setSettledIndex] = useState(defaultSelected);
  const [step, setStep] = useState(56);
  const [dragging, setDragging] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const posRef = useRef(defaultSelected);
  const targetRef = useRef(defaultSelected);
  const stepRef = useRef(56);
  const rafRef = useRef(0);
  const lastTickRef = useRef(0);
  const interactedRef = useRef(false);
  const lastJumpedRef = useRef(defaultSelected);
  const pendingSettleRef = useRef<{ index: number; since: number } | null>(null);
  const snapTimerRef = useRef(0);
  const dragStartRef = useRef<{ y: number; target: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef(0);
  const maxIndex = items.length - 1;

  const jumpTo = useCallback(
    (index: number) => {
      const item = items[index];
      if (!item) return;
      lastJumpedRef.current = index;
      setSettledIndex(index);
      document
        .getElementById(item.id)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [items],
  );

  const checkSettle = useCallback(
    (now: number) => {
      const target = targetRef.current;
      if (!Number.isInteger(target) || Math.abs(posRef.current - target) > 0.01) {
        pendingSettleRef.current = null;
        return;
      }
      const index = target;
      const pending = pendingSettleRef.current;
      if (!pending || pending.index !== index) {
        pendingSettleRef.current = { index, since: now };
        return;
      }
      if (now - pending.since >= SETTLE_MS) {
        pendingSettleRef.current = null;
        if (lastJumpedRef.current !== index) {
          if (interactedRef.current) jumpTo(index);
          lastJumpedRef.current = index;
          setSettledIndex(index);
        }
      }
    },
    [jumpTo],
  );

  const ensureLoop = useCallback(() => {
    if (rafRef.current) return;
    lastTickRef.current = performance.now();
    const tick = (now: number) => {
      rafRef.current = 0;
      const dt = Math.max(1, now - lastTickRef.current);
      lastTickRef.current = now;
      if (!dragStartRef.current) {
        const diff = targetRef.current - posRef.current;
        if (Math.abs(diff) > 0.0004) {
          const alpha = 1 - Math.exp(-dt / 200);
          posRef.current += diff * alpha;
          if (Math.abs(targetRef.current - posRef.current) <= 0.0004) {
            posRef.current = targetRef.current;
          }
          setPos(posRef.current);
        }
      }
      checkSettle(now);
      const settled =
        Math.abs(targetRef.current - posRef.current) <= 0.01 &&
        Number.isInteger(targetRef.current) &&
        !pendingSettleRef.current;
      if (!settled || dragStartRef.current) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [checkSettle]);

  const setTarget = useCallback(
    (value: number, snap = false) => {
      targetRef.current = clamp(snap ? Math.round(value) : value, 0, maxIndex);
      pendingSettleRef.current = null;
      ensureLoop();
    },
    [ensureLoop, maxIndex],
  );

  // Measure the step (item height + gap) from the first item so
  // drag/wheel maths follow the responsive label size.
  useEffect(() => {
    const measure = () => {
      const first = itemRefs.current[0];
      if (!first) return;
      const next = Math.round(first.offsetHeight + 14);
      if (next > 0 && next !== stepRef.current) {
        stepRef.current = next;
        setStep(next);
      }
    };
    measure();
    document.fonts?.ready.then(measure).catch(() => {});
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [reduced]);

  // Native wheel listener (passive: false) so hovering the wheel
  // spins it instead of scrolling the page. The wheel panel is a
  // small, bounded area; touch scrolling is unaffected (pan-y).
  useEffect(() => {
    const track = trackRef.current;
    if (!track || reduced) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      interactedRef.current = true;
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      const next = clamp(targetRef.current + (delta / stepRef.current) * 0.45, 0, maxIndex);
      targetRef.current = next;
      pendingSettleRef.current = null;
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = window.setTimeout(() => {
        setTarget(targetRef.current, true);
      }, 180);
      ensureLoop();
    };
    track.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      track.removeEventListener('wheel', onWheel);
      window.clearTimeout(snapTimerRef.current);
    };
  }, [ensureLoop, maxIndex, reduced, setTarget]);

  useEffect(
    () => () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      window.clearTimeout(snapTimerRef.current);
      window.clearTimeout(suppressTimerRef.current);
    },
    [],
  );

  if (items.length === 0) return null;

  const wrapRef = (index: number) => (el: HTMLButtonElement | null) => {
    itemRefs.current[index] = el;
  };

  if (reduced) {
    return (
      <div className={styles.panel}>
        {title ? <p className={styles.eyebrow}>{title}</p> : null}
        <ul className={styles.plainList} aria-label={ariaLabel}>
          {items.map((item) => (
            <li key={item.id}>
              <a className={styles.plainLink} href={`#${item.id}`}>
                {item.label}
                {typeof item.count === 'number' ? (
                  <span className={styles.count}>
                    {item.count} {item.count === 1 ? 'walkthrough' : 'walkthroughs'}
                  </span>
                ) : null}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const selectIndex = (index: number) => {
    interactedRef.current = true;
    setTarget(index, true);
    jumpTo(index);
  };

  const onItemClick = (index: number) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      window.clearTimeout(suppressTimerRef.current);
      return;
    }
    selectIndex(index);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    // Touch keeps native page scroll; mouse/pen may drag the wheel.
    if (event.pointerType === 'touch' || event.button !== 0) return;
    interactedRef.current = true;
    dragStartRef.current = {
      y: event.clientY,
      target: targetRef.current,
      moved: false,
    };
    setDragging(true);
    pendingSettleRef.current = null;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag) return;
    const dy = event.clientY - drag.y;
    if (Math.abs(dy) > 6) drag.moved = true;
    const next = clamp(drag.target - dy / stepRef.current, 0, maxIndex);
    targetRef.current = next;
    posRef.current = next;
    setPos(next);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const wasMoved = dragStartRef.current.moved;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Capture already released.
    }
    dragStartRef.current = null;
    setDragging(false);
    if (wasMoved || event.type === 'pointercancel') {
      // A real drag: snap to the nearest item and swallow the
      // click that follows the pointer-up.
      suppressClickRef.current = true;
      window.clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);
      setTarget(targetRef.current, true);
      return;
    }
    // No drag movement: this was a click on an item. Pointer
    // capture retargets the ensuing click to the track, so select
    // from the element under the pointer here and suppress the
    // follow-up click event.
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const button = hit instanceof Element ? hit.closest('button[data-wheel-index]') : null;
    const index = button ? Number(button.getAttribute('data-wheel-index')) : NaN;
    if (!Number.isNaN(index)) {
      suppressClickRef.current = true;
      window.clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);
      selectIndex(index);
    } else {
      setTarget(targetRef.current, true);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const current = Math.round(targetRef.current);
    let next: number | null = null;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = current + 1;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = current - 1;
    else if (event.key === 'PageDown') next = current + 3;
    else if (event.key === 'PageUp') next = current - 3;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = maxIndex;
    else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      interactedRef.current = true;
      jumpTo(clamp(Math.round(targetRef.current), 0, maxIndex));
      return;
    }
    if (next === null) return;
    event.preventDefault();
    interactedRef.current = true;
    setTarget(next, true);
  };

  const activeIndex = clamp(Math.round(pos), 0, maxIndex);
  const trackHeight = step * 4.4;

  return (
    <div className={styles.panel}>
      {title ? <p className={styles.eyebrow}>{title}</p> : null}
      {hint ? <p className={styles.hint}>{hint}</p> : null}
      <div
        ref={trackRef}
        className={`${styles.track} ${dragging ? styles.isDragging : ''}`}
        style={{ height: trackHeight }}
        role="listbox"
        aria-label={ariaLabel}
        aria-activedescendant={
          items[activeIndex] ? `option-wheel-${items[activeIndex].id}` : undefined
        }
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <span aria-hidden="true" className={`${styles.marker} ${styles.markerLeft}`} />
        <span aria-hidden="true" className={`${styles.marker} ${styles.markerRight}`} />
        {items.map((item, index) => {
          const position = index - pos;
          const distance = Math.abs(position);
          const visible = distance <= SHOW_WINDOW;
          if (!visible) return null;
          const y = position * step;
          const bow = CURVE_PX * Math.pow(distance, 1.5);
          const tilt = -position * TILT_DEG;
          const scale = Math.max(0.8, 1 - distance * 0.06);
          const opacity = clamp(1 - distance * 0.28, 0.08, 1);
          const blur = distance > 1 ? Math.min((distance - 1) * 2, 4) : 0;
          const isActive = index === activeIndex;
          return (
            <button
              key={item.id}
              ref={wrapRef(index)}
              id={`option-wheel-${item.id}`}
              type="button"
              role="option"
              aria-selected={isActive}
              data-wheel-index={index}
              aria-label={
                typeof item.count === 'number'
                  ? `${item.label}, ${item.count} ${item.count === 1 ? 'walkthrough' : 'walkthroughs'}`
                  : item.label
              }
              tabIndex={-1}
              className={`${styles.item} ${isActive ? styles.itemActive : ''}`}
              style={{
                transform: `translate(-50%, -50%) translateY(${y.toFixed(1)}px) translateX(${bow.toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
                opacity,
                filter: blur ? `blur(${blur.toFixed(1)}px)` : undefined,
                zIndex: 10 - Math.round(distance),
              }}
              onClick={() => onItemClick(index)}
            >
              <span className={styles.itemLabel}>{item.label}</span>
              {typeof item.count === 'number' ? (
                <span className={styles.count}>{item.count}</span>
              ) : null}
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {items[settledIndex]
          ? `${items[settledIndex].label} selected`
          : ''}
      </p>
    </div>
  );
}
