'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import {
  Check,
  FileCode2,
  PenLine,
  RotateCcw,
  Search,
  Terminal,
  X,
  type LucideIcon,
} from 'lucide-react';
import styles from './CallChip.module.css';

/**
 * CallChip — own-code take on the tool-call chip from Yash's 26 Dec 2026
 * reference: a status pill whose fill wipes across as a live timer ticks,
 * ending as done (orange wash + check, #f97316 per his link) or error
 * (red tint + shake, retry when onRetry/onClick is set). No reference
 * code or assets are copied; the surface, ink and hairline come from the
 * intCP light/dark tokens so it blends into the playground toolbar.
 *
 * Accessibility: glyphs and the ticking timer are aria-hidden; a button
 * root takes its name from ariaLabel and a static root carries one
 * sr-only status line, so screen readers never hear the timer tick.
 * Reduced motion parks the fill statically and drops the shake.
 */

export type CallChipStatus = 'idle' | 'running' | 'done' | 'error';
export type CallChipIcon = 'terminal' | 'file' | 'edit' | 'search';

const ICONS: Record<CallChipIcon, LucideIcon> = {
  terminal: Terminal,
  file: FileCode2,
  edit: PenLine,
  search: Search,
};

const STATUS_CLASS: Record<CallChipStatus, string> = {
  idle: styles.statusIdle,
  running: styles.statusRunning,
  done: styles.statusDone,
  error: styles.statusError,
};

export function formatCallChipElapsed(ms?: number): string | null {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return null;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

function useReducedMotion(): boolean {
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

function useRunningElapsed(running: boolean): number {
  const [tick, setTick] = useState<{ start: number; now: number } | null>(null);
  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const id = window.setInterval(
      () => setTick({ start, now: performance.now() }),
      47,
    );
    return () => window.clearInterval(id);
  }, [running]);
  return tick && running ? tick.now - tick.start : 0;
}

export interface CallChipProps {
  icon?: CallChipIcon;
  name: string;
  argument?: string;
  status?: CallChipStatus;
  /** Ms for the running fill to reach its 90% park. */
  expectedMs?: number;
  /** Chip height in px; font and glyph follow. */
  size?: number;
  /** Corner radius in px; default is a pill (half the height). */
  radius?: number;
  doneColor?: string;
  errorColor?: string;
  showTimer?: boolean;
  /** Final elapsed for done/error; running ticks live on its own. */
  timerMs?: number;
  /** One static sr-only / button status line. */
  statusLabel?: string;
  /** Button accessible name (part of srText when omitted). */
  ariaLabel?: string;
  /** Error-state retry; makes the chip a button. */
  onRetry?: () => void;
  /** Makes idle/done chips a button (e.g. the Run action). */
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export default function CallChip({
  icon = 'terminal',
  name,
  argument,
  status = 'idle',
  expectedMs = 2500,
  size = 34,
  radius,
  doneColor = '#f97316',
  errorColor = '#ef4444',
  showTimer = true,
  timerMs,
  statusLabel,
  ariaLabel,
  onRetry,
  onClick,
  disabled = false,
  className = '',
  style,
}: CallChipProps) {
  const reducedMotion = useReducedMotion();
  const liveElapsed = useRunningElapsed(status === 'running');

  const shownMs = status === 'running' ? liveElapsed : timerMs;
  const displayTimer = showTimer ? formatCallChipElapsed(shownMs) : null;

  // Running fill parks at 90% until resolution; done/error complete it.
  const progress =
    status === 'idle'
      ? 0
      : reducedMotion
        ? status === 'running'
          ? 90
          : 100
        : status === 'running'
          ? Math.min(90, expectedMs > 0 ? (liveElapsed / expectedMs) * 90 : 90)
          : 100;

  const settled = status === 'done' || status === 'error';
  const Glyph: LucideIcon =
    status === 'done' ? Check : status === 'error' ? (onRetry ? RotateCcw : X) : ICONS[icon];
  const glyphSize = Math.max(14, Math.round(size * 0.52));

  const srText =
    statusLabel ??
    `${name}${argument ? ` ${argument}` : ''} ${
      status === 'running' ? 'running' : status === 'done' ? 'done' : status === 'error' ? 'failed' : 'ready'
    }${status !== 'running' && displayTimer ? ` in ${displayTimer}` : ''}`;

  const rootStyle = {
    height: size,
    borderRadius: radius ?? size / 2,
    fontSize: Math.max(11, Math.round(size * 0.38)),
    ...style,
    '--callchip-done': doneColor,
    '--callchip-error': errorColor,
    '--callchip-shake': '6px',
  } as CSSProperties;

  const content = (
    <>
      <span
        className={styles.fill}
        style={{ width: `${progress}%` }}
        aria-hidden="true"
        data-callchip-fill={status}
      />
      <span className={styles.content}>
        <span
          key={status}
          className={`${styles.glyph} ${settled ? styles.glyphSettled : ''}`}
          aria-hidden="true"
        >
          <Glyph width={glyphSize} height={glyphSize} aria-hidden="true" />
        </span>
        <span className={styles.text} aria-hidden="true">
          <span className={styles.name}>{name}</span>
          {argument ? <span className={styles.argument}>{argument}</span> : null}
        </span>
        {displayTimer ? (
          <span className={styles.timer} aria-hidden="true">
            {displayTimer}
          </span>
        ) : null}
      </span>
      <span className="sr-only">{srText}</span>
    </>
  );

  const rootClass = `${styles.root} ${STATUS_CLASS[status]} ${className}`;
  const handleClick = status === 'error' && onRetry ? onRetry : onClick;

  if (handleClick) {
    return (
      <button
        type="button"
        className={rootClass}
        style={rootStyle}
        onClick={handleClick}
        disabled={disabled}
        aria-label={ariaLabel ?? srText}
        data-callchip-status={status}
      >
        {content}
      </button>
    );
  }

  return (
    <span className={rootClass} style={rootStyle} data-callchip-status={status}>
      {content}
    </span>
  );
}
