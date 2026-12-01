'use client';

import { useState, useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { useToast } from '@/components/ToastProvider';
import { logReview, getReviewState } from '@/actions/spaced-repetition';

interface SpacedRepTrackerProps {
  problemSlug: string;
}

const SCORE_CONFIG: Record<number, { label: string; desc: string; color: string }> = {
  0: { label: '0', desc: 'Blackout', color: 'text-red-700 bg-red-50 border-red-200' },
  1: { label: '1', desc: 'Wrong', color: 'text-red-600 bg-red-50 border-red-200' },
  2: { label: '2', desc: 'Hard', color: 'text-amber-600 bg-amber-50 border-amber-200' },
  3: { label: '3', desc: 'OK', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  4: { label: '4', desc: 'Good', color: 'text-blue-600 bg-blue-50 border-blue-200' },
  5: { label: '5', desc: 'Easy', color: 'text-primary bg-[rgba(194, 65, 12, 0.07)] border-[rgba(194, 65, 12, 0.25)]' },
};

export default function SpacedRepTracker({ problemSlug }: SpacedRepTrackerProps) {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();
  const { showToast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [selectedScore, setSelectedScore] = useState<number | null>(null);
  const [interval, setInterval] = useState<number | null>(null);
  const [repetition, setRepetition] = useState<number | null>(null);
  const [ef, setEf] = useState<number | null>(null);

  // Load existing review state on mount
  useEffect(() => {
    if (isLoaded && isSignedIn) {
      getReviewState(problemSlug).then((state) => {
        if (state) {
          setInterval(state.interval);
          setRepetition(state.repetition);
          setEf(state.easinessFactor);
        }
      }).catch(() => {});
    }
  }, [isLoaded, isSignedIn, problemSlug]);

  function handleScore(score: number) {
    if (!isLoaded) return;

    if (!isSignedIn) {
      router.push('/sign-in');
      return;
    }

    // Optimistic UI — show selected immediately
    setSelectedScore(score);

    startTransition(async () => {
      const result = await logReview(problemSlug, score);

      if (result.success) {
        setInterval(result.interval ?? null);
        setRepetition(result.repetition ?? null);
        setEf(result.easinessFactor ?? null);
        showToast(
          `Logged! Next review in ${result.interval} day${result.interval === 1 ? '' : 's'}.`,
          'success'
        );
      } else {
        setSelectedScore(null);
        showToast(result.error || 'Failed to log review.', 'warning');
      }
    });
  }

  return (
    <div className="border border-hairline rounded-lg p-5 bg-surface-pearl shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-medium text-ink">Spaced Repetition</h3>
        {interval !== null && (
          <span className="font-fragment text-xs text-ink-muted-48">
            Next in{' '}
            <span className="font-semibold text-primary">{interval}d</span>
          </span>
        )}
      </div>

      {/* SM-2 stats */}
      {repetition !== null && (
        <div className="flex items-center gap-3 mb-3">
          <span className="font-fragment text-[11px] text-ink-muted-48">
            Rep: <span className="text-ink">{repetition}</span>
          </span>
          {ef !== null && (
            <span className="font-fragment text-[11px] text-ink-muted-48">
              EF: <span className="text-ink">{ef.toFixed(2)}</span>
            </span>
          )}
        </div>
      )}

      <p className="text-xs text-ink-muted-48 mb-4">
        Rate your confidence (0–5). The SM-2 algorithm schedules your next review.
      </p>

      {/* Score buttons 0-5 */}
      <div className="flex items-center gap-1.5">
        {[0, 1, 2, 3, 4, 5].map((score) => {
          const isActive = selectedScore === score;
          const { label, desc, color } = SCORE_CONFIG[score];

          return (
            <button
              key={score}
              onClick={() => handleScore(score)}
              disabled={isPending}
              className={`flex flex-col items-center gap-0.5 rounded-md border px-2.5 py-2 transition-all duration-200 ${
                isActive
                  ? color
                  : 'border-transparent text-ink-muted-48 hover:bg-canvas-parchment hover:text-ink'
              } ${isPending ? 'opacity-50 cursor-wait' : 'cursor-pointer'}`}
            >
              <span className="font-fragment text-sm font-semibold leading-none">
                {label}
              </span>
              <span className="text-[9px] leading-none">{desc}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
