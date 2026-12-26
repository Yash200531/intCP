'use client';

import { useEffect, useState } from 'react';

/**
 * LatticeLoader — own-code take on the arrow lattice loader effect,
 * tuned from Yash's 26 Dec 2026 reference settings:
 * - pattern="arrow": a 3x3 lattice of right-pointing chevrons with a
 *   diagonal wave sweeping across the grid (working/loading).
 * - status="done": the wave freezes, the cells dissolve, and a check
 *   settles over the lattice.
 * - status="error": the wave freezes, the cells dissolve, and a cross
 *   settles over the lattice.
 *
 * The colour follows `currentColor`, so it takes the surrounding
 * button/banner/toast tone in both themes. Reduced motion stops the
 * wave and the symbol pop (see the lattice rules in globals.css);
 * the final check/cross and the stage text stay readable either way.
 * The optional stopwatch runs only in the working state and stops
 * with it.
 */

export type LatticeStatus = 'working' | 'done' | 'error';

interface LatticeLoaderProps {
  status?: LatticeStatus;
  /** Total size of the 3x3 lattice in px. */
  size?: number;
  /** Optional verb shown beside the lattice (e.g. the current stage). */
  label?: string;
  /** Show a live stopwatch beside the label; working state only. */
  showTimer?: boolean;
  className?: string;
}

const CELLS = Array.from({ length: 9 }, (_, i) => ({
  row: Math.floor(i / 3),
  col: i % 3,
}));

function useWorkingTimer(running: boolean) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsed((value) => Math.round((value + 0.1) * 10) / 10);
    }, 100);
    return () => window.clearInterval(id);
  }, [running]);
  return elapsed;
}

export default function LatticeLoader({
  status = 'working',
  size = 24,
  label,
  showTimer = false,
  className = '',
}: LatticeLoaderProps) {
  const elapsed = useWorkingTimer(status === 'working' && showTimer);
  const settled = status !== 'working';

  return (
        <span
      className={`inline-flex items-center gap-2 ${settled ? `lattice-status-${status}` : ''} ${className}`}
      data-lattice-status={status}
    >
      <span
        aria-hidden="true"
        className="relative inline-grid shrink-0"
        style={{
          width: size,
          height: size,
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: Math.max(1, Math.round(size * 0.08)),
        }}
      >
        {CELLS.map((cell) => (
          <span
            key={`${cell.row}-${cell.col}`}
            className="lattice-cell inline-flex items-center justify-center"
            style={{ animationDelay: `${(cell.row + cell.col) * 0.12}s` }}
          >
            <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" aria-hidden="true">
              <path
                d="M9 5 L16 12 L9 19"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        ))}
        {settled && (
          <svg
            className="lattice-symbol absolute inset-0"
            viewBox="0 0 24 24"
            width={size}
            height={size}
            fill="none"
            aria-hidden="true"
          >
            {status === 'done' ? (
              <path
                d="M4.5 12.5 L9.5 17.5 L19.5 6.5"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <>
                <path d="M6 6 L18 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M18 6 L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
              </>
            )}
          </svg>
        )}
      </span>
      {label ? <span>{label}</span> : null}
      {showTimer && status === 'working' ? (
        <span aria-hidden="true" className="text-xs font-normal tabular-nums text-ink-muted-48">
          {elapsed.toFixed(1)}s
        </span>
      ) : null}
    </span>
  );
}
