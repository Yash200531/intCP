'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';

/**
 * BellNotifyToggle — per-issue "notify me" pill for the Yours inbox,
 * written from scratch in intCP's theme (no component library code
 * copied). Pressing it rings the bell (a short decaying swing from a
 * top pivot, with two sound-wave arcs), crossfades the label and
 * unfurls the pill to the wider on-label; an external value change
 * (poll refresh) never rings it.
 *
 * Controlled: `pressed` is the server-persisted owner opt-in for the
 * thread (default off). `onToggle` fires with the next value on every
 * press; the parent saves it and owns busy/error state. The label is
 * the rendered text itself (keyed swap on press) - no measured-width
 * slot - so the pill always sizes to the full label and cannot clip
 * it the way the old measurement did before webfonts settled.
 */

const OFF_LABEL = 'Notify me';
const ON_LABEL = "You'll be notified";
const RING_MS = 820;

interface BellNotifyToggleProps {
  pressed: boolean;
  disabled?: boolean;
  onToggle: (next: boolean) => void;
  describedBy?: string;
}

export default function BellNotifyToggle({
  pressed,
  disabled = false,
  onToggle,
  describedBy,
}: BellNotifyToggleProps) {
  const [ringKey, setRingKey] = useState(0);
  const [ringing, setRinging] = useState(false);
  const ringTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (ringTimerRef.current !== null) window.clearTimeout(ringTimerRef.current);
    };
  }, []);

  function handlePress() {
    if (disabled) return;
    setRingKey((k) => k + 1);
    setRinging(true);
    if (ringTimerRef.current !== null) window.clearTimeout(ringTimerRef.current);
    ringTimerRef.current = window.setTimeout(() => setRinging(false), RING_MS + 60);
    onToggle(!pressed);
  }

  return (
    <span className="relative inline-flex shrink-0">
      <button
        type="button"
        aria-pressed={pressed}
        aria-label="Get notified when the intCP team replies to this issue"
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={handlePress}
        className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-60 ${
          pressed
            ? 'border-primary bg-primary text-white shadow-sm hover:bg-primary-focus'
            : 'border-hairline bg-surface-pearl text-ink hover:border-primary/60 hover:text-primary'
        }`}
      >
        <span className="relative inline-flex shrink-0">
          <span
            key={ringKey}
            className={ringing ? 'intcp-bell-swing block' : 'block'}
            style={{ transformOrigin: '50% 16%' }}
          >
            <Bell size={16} aria-hidden="true" fill={pressed ? 'currentColor' : 'none'} />
          </span>
          {ringing ? (
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="pointer-events-none absolute -right-2.5 -top-2"
            >
              <path className="intcp-bell-wave" d="M14.5 7a4.5 4.5 0 0 1 2.8 2.8" />
              <path className="intcp-bell-wave intcp-bell-wave-2" d="M13.8 3.8a8 8 0 0 1 5.4 5.4" />
            </svg>
          ) : null}
        </span>
        <span key={pressed ? 'on' : 'off'} className="block whitespace-nowrap leading-5">
          {pressed ? ON_LABEL : OFF_LABEL}
        </span>
      </button>
      <style>{`
        @keyframes intcp-bell-swing {
          0% { transform: rotate(0deg); }
          12% { transform: rotate(17deg); }
          28% { transform: rotate(-14deg); }
          44% { transform: rotate(11deg); }
          60% { transform: rotate(-8deg); }
          76% { transform: rotate(5deg); }
          90% { transform: rotate(-2deg); }
          100% { transform: rotate(0deg); }
        }
        .intcp-bell-swing { animation: intcp-bell-swing 820ms ease-in-out; will-change: transform; }
        @keyframes intcp-bell-wave {
          0% { opacity: 0; transform: scale(0.7); }
          25% { opacity: 0.9; }
          100% { opacity: 0; transform: scale(1.15); }
        }
        .intcp-bell-wave {
          opacity: 0;
          transform-box: fill-box;
          transform-origin: left bottom;
          animation: intcp-bell-wave 820ms ease-out forwards;
        }
        .intcp-bell-wave-2 { animation-delay: 140ms; }
        @media (prefers-reduced-motion: reduce) {
          .intcp-bell-swing, .intcp-bell-wave { animation: none !important; }
        }
      `}</style>
    </span>
  );
}
