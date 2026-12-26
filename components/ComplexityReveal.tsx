'use client';

import { useRef, useState, type ReactNode, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import type { ProblemComplexities } from '@/lib/complexityReveal';

/**
 * ComplexityReveal — inside-box hover effect for a problem box.
 *
 * The box keeps its exact size and its exact resting content. On hover
 * (mouse), on focus (keyboard) or on tap (touch, no hover on phones)
 * the resting content crossfades out and the Time / Space complexity
 * fades in inside the same rectangle. Nothing moves, nothing resizes:
 * the overlay is absolutely positioned over the resting content with
 * pointer-events disabled, so the box underneath stays fully usable.
 *
 * Touch on a navigable box (the /problems listing card, a Link):
 * the first tap reveals (navigation is held), the second tap follows
 * the link as usual. Mouse clicks never wait — hover has already
 * revealed, so a mouse click navigates immediately.
 *
 * Hover/focus scope: this wrapper is a named group, and it also
 * honours an ancestor `group` (the listing Link carries that class and
 * is the focusable element there, so keyboard focus on the Link must
 * reveal too). The global prefers-reduced-motion rules collapse the
 * transition duration site-wide.
 *
 * Scope is controlled by lib/complexityReveal.ts — callers only
 * render this component when isComplexityRevealEnabled(slug) is true
 * and its values could be read, so any uncovered box renders exactly
 * as before.
 */
interface ComplexityRevealProps {
  complexities: ProblemComplexities;
  children: ReactNode;
  className?: string;
  overlayClassName?: string;
  hint?: string;
  /** Make the wrapper itself keyboard-focusable (detail-page header). */
  focusable?: boolean;
  /** First touch tap reveals instead of following the wrapping link. */
  interceptTouchTap?: boolean;
  ariaLabel?: string;
}

export default function ComplexityReveal({
  complexities,
  children,
  className = '',
  overlayClassName = 'bg-surface-pearl',
  hint,
  focusable = false,
  interceptTouchTap = false,
  ariaLabel,
}: ComplexityRevealProps) {
  const [touched, setTouched] = useState(false);
  const lastPointerTypeRef = useRef<string>('');

  const isTouchInteraction = () =>
    lastPointerTypeRef.current === 'touch' ||
    (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    lastPointerTypeRef.current = event.pointerType || '';
  };

  const handlePointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch') setTouched(false);
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!isTouchInteraction()) return;
    if (interceptTouchTap) {
      if (!touched) {
        event.preventDefault();
        event.stopPropagation();
        setTouched(true);
      }
      // Second tap: leave the event alone so the link navigates.
    } else {
      setTouched((prev) => !prev);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!focusable) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setTouched((prev) => !prev);
    }
  };

  const defaultFade = touched
    ? 'opacity-0'
    : 'opacity-100 group-hover/complexity-reveal:opacity-0 group-focus-visible/complexity-reveal:opacity-0 group-hover:opacity-0 group-focus-visible:opacity-0';
  // Rollout fit guard: a few walkthroughs state long values verbatim
  // (e.g. "push O(1); pop/peek amortised O(1)."). At the pilot size
  // that wraps past the listing card's height and clips the overlay
  // labels, so long values render one step smaller and stay inside
  // the same box. Short values (the pilot case) are unchanged.
  const valueSize = (value: string) =>
    value.length > 20 ? 'text-[15px]' : 'text-[20px]';

  const overlayFade = touched
    ? 'opacity-100'
    : 'opacity-0 group-hover/complexity-reveal:opacity-100 group-focus-visible/complexity-reveal:opacity-100 group-hover:opacity-100 group-focus-visible:opacity-100';

  return (
    <div
      data-complexity-reveal=""
      data-time-complexity={complexities.time}
      data-space-complexity={complexities.space}
      className={`group/complexity-reveal relative ${className}`.trim()}
      tabIndex={focusable ? 0 : undefined}
      role={focusable ? 'group' : undefined}
      aria-label={focusable ? ariaLabel : undefined}
      onPointerDown={handlePointerDown}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onBlur={focusable ? () => setTouched(false) : undefined}
    >
      <div className={`transition-opacity duration-300 ease-out ${defaultFade}`}>
        {children}
      </div>
      <div
        aria-live="polite"
        className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-300 ease-out ${overlayClassName} ${overlayFade}`}
      >
        <div className="flex flex-col items-center gap-1.5 px-4 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted-48">
            Complexity
          </span>
          <div className="flex items-center gap-5 sm:gap-7">
            <span className="flex flex-col items-center gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted-48">Time</span>
              <span className={`font-mono ${valueSize(complexities.time)} font-semibold leading-none text-primary`}>{complexities.time}</span>
            </span>
            <span aria-hidden="true" className="h-9 w-px bg-hairline" />
            <span className="flex flex-col items-center gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted-48">Space</span>
              <span className={`font-mono ${valueSize(complexities.space)} font-semibold leading-none text-primary`}>{complexities.space}</span>
            </span>
          </div>
          {hint ? <span className="text-[11px] text-ink-muted-48">{hint}</span> : null}
        </div>
      </div>
    </div>
  );
}
