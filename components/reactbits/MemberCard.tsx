'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import styles from './MemberCard.module.css';

/**
 * MemberCard - own-code holographic member card for the signed-in
 * Yours header, after the general feel of the provided reference
 * settings (no reference code, assets or card art reused):
 * intensity 0.85, edge sparkle 0.8, frame 4%, glare 0.5,
 * tilt up to 14deg, hover scale 1.04, radius 16px, slow idle
 * shimmer drifting the light/tilt, soft shadow following tilt.
 *
 * The holo layers stay strong in motion - a conic foil sweep,
 * burst rings and a glitter field travel with the light, the
 * border ring catches the light, and a glossy glare follows the
 * pointer - but the face is built for legibility at rest: foil
 * and glitter are masked toward the edges/right side, and the
 * text sits on a solid dark scrim above those layers with larger
 * type and a solid MEMBER chip, so no sparkle crosses the words.
 * v1 put the full foil/glitter wash over the whole face and
 * Yash judged the resting card muddy and washed out; this keeps
 * the unmistakable holo tilt/sweep while the words stay clean.
 *
 * Behaviour:
 * - Pointer (mouse, pen, touch) drives tilt/glare/foil position;
 *   vertical page scroll stays untouched (touch-action: pan-y).
 * - No pointer: a slow idle drift keeps the foil shimmering.
 * - Keyboard: the card is focusable, arrows nudge the light to
 *   either edge; focus lifts the card like hover does.
 * - Reduced motion: a flat static card - no tilt, no glare
 *   travel, no idle drift, no sparkle animation.
 * - Content is personalized only from values the caller passes
 *   (display name / handle already available on the Yours page).
 *   No email, no invented date or member number; with no usable
 *   name the card simply shows the brand and the thanks line.
 * - Screen readers get one label naming the card; every foil
 *   layer is decorative and aria-hidden.
 */

const TILT_MAX = 14;
const HOVER_SCALE = 1.04;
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

interface MemberCardProps {
  /** Display name already available to the page, if any. */
  name?: string | null;
  /** Username/displayUsername already available to the page, if any. */
  handle?: string | null;
}

export default function MemberCard({ name, handle }: MemberCardProps) {
  const reduced = useSyncExternalStore(
    subscribeReduced,
    getReducedSnapshot,
    getReducedServerSnapshot,
  );
  const cardRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ active: false, mx: 0.5, my: 0.5, lifted: false });

  useEffect(() => {
    if (reduced) return;
    const card = cardRef.current;
    if (!card) return;

    const current = { mx: 0.5, my: 0.5, lift: 1 };
    let raf = 0;
    let last = performance.now();

    const applyVars = () => {
      const rx = (0.5 - current.my) * TILT_MAX * 2;
      const ry = (current.mx - 0.5) * TILT_MAX * 2;
      card.style.setProperty('--mx', current.mx.toFixed(4));
      card.style.setProperty('--my', current.my.toFixed(4));
      card.style.setProperty('--rx', rx.toFixed(3));
      card.style.setProperty('--ry', ry.toFixed(3));
      card.style.setProperty('--lift', current.lift.toFixed(4));
      card.dataset.mx = current.mx.toFixed(3);
      card.dataset.my = current.my.toFixed(3);
      card.dataset.tiltX = rx.toFixed(2);
      card.dataset.tiltY = ry.toFixed(2);
      card.dataset.lift = current.lift.toFixed(3);
    };

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(1, now - last));
      last = now;
      const pointer = pointerRef.current;
      let targetMx: number;
      let targetMy: number;
      if (pointer.active) {
        targetMx = pointer.mx;
        targetMy = pointer.my;
      } else {
        // Idle shimmer: slow drift so the foil keeps moving.
        targetMx = 0.5 + 0.34 * Math.sin(now * 0.00062);
        targetMy = 0.5 + 0.3 * Math.sin(now * 0.00084 + 1.35);
      }
      const targetLift = pointer.lifted ? HOVER_SCALE : 1;
      const alpha = Math.min(0.9, 1 - Math.pow(0.62, dt / 16.7));
      const liftAlpha = Math.min(0.9, 1 - Math.pow(0.78, dt / 16.7));
      current.mx += (targetMx - current.mx) * alpha;
      current.my += (targetMy - current.my) * alpha;
      current.lift += (targetLift - current.lift) * liftAlpha;
      applyVars();
      raf = window.requestAnimationFrame(tick);
    };

    applyVars();
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [reduced]);

  const displayName = name?.trim() ? name.trim() : null;
  const cleanHandle = handle?.trim() ? handle.trim() : null;
  const labelName = displayName ?? cleanHandle;
  const accessibleLabel = labelName
    ? `intCP member card for ${labelName}`
    : 'intCP member card';

  const setFromPointer = (clientX: number, clientY: number) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    pointerRef.current = {
      active: true,
      lifted: true,
      mx: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
      my: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)),
    };
  };

  const releasePointer = () => {
    pointerRef.current = { active: false, lifted: false, mx: 0.5, my: 0.5 };
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 0.14;
    const pointer = pointerRef.current;
    let { mx, my } = pointer;
    if (!pointer.active) {
      mx = 0.5;
      my = 0.5;
    }
    if (event.key === 'ArrowRight') mx = Math.min(1, mx + step);
    else if (event.key === 'ArrowLeft') mx = Math.max(0, mx - step);
    else if (event.key === 'ArrowDown') my = Math.min(1, my + step);
    else if (event.key === 'ArrowUp') my = Math.max(0, my - step);
    else return;
    event.preventDefault();
    pointerRef.current = { active: true, lifted: true, mx, my };
  };

  return (
    <div
      ref={cardRef}
      data-member-card=""
      data-reduced={reduced ? 'true' : 'false'}
      data-mx="0.500"
      data-my="0.500"
      data-tilt-x="0.00"
      data-tilt-y="0.00"
      data-lift="1.000"
      className={`${styles.root} ${reduced ? styles.reduced : ''}`}
      tabIndex={0}
      role="img"
      aria-label={accessibleLabel}
      onPointerEnter={(event) => setFromPointer(event.clientX, event.clientY)}
      onPointerMove={(event) => setFromPointer(event.clientX, event.clientY)}
      onPointerDown={(event) => setFromPointer(event.clientX, event.clientY)}
      onPointerLeave={releasePointer}
      onPointerCancel={releasePointer}
      onFocus={() => {
        pointerRef.current = { ...pointerRef.current, lifted: true };
      }}
      onBlur={releasePointer}
      onKeyDown={onKeyDown}
    >
      <div aria-hidden="true" className={styles.shadow} />
      <div aria-hidden="true" className={styles.card}>
        <div className={`${styles.layer} ${styles.glitter}`} />
        <div className={`${styles.layer} ${styles.foil}`} />
        <div className={`${styles.layer} ${styles.bursts}`} />
        <div className={styles.scrim} />
        <div className={styles.content}>
          <div className={styles.topRow}>
            <span className={styles.brand}>
              int<span className={styles.brandCp}>CP</span>
            </span>
            <span className={styles.label}>intCP MEMBER</span>
          </div>

          <div className={styles.middle}>
            {labelName ? <p className={styles.name}>{labelName}</p> : null}
            {cleanHandle && displayName && cleanHandle !== displayName ? (
              <p className={styles.handle}>@{cleanHandle}</p>
            ) : null}
            <p className={styles.thanks}>thanks for being here</p>
          </div>

          <div className={styles.bottomRow}>
            <span className={styles.bottomText}>your corner of intCP</span>
            <span className={styles.spark}>✦</span>
          </div>
        </div>
        <div className={`${styles.layer} ${styles.glare}`} />
        <div className={`${styles.layer} ${styles.edge}`} />
      </div>
    </div>
  );
}
