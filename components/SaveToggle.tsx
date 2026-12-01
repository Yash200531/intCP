'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { Toggle } from '@/components/ui/toggle';
import { useToast } from '@/components/ToastProvider';
import { saveProblem, isBookmarked } from '@/actions/bookmarks';

interface SaveToggleProps {
  problemSlug: string;
  className?: string;
}

export default function SaveToggle({ problemSlug, className }: SaveToggleProps) {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();
  const { showToast } = useToast();
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  // Check initial bookmark state
  useEffect(() => {
    if (isLoaded && isSignedIn) {
      isBookmarked(problemSlug).then(setSaved).catch(() => {});
    }
  }, [isLoaded, isSignedIn, problemSlug]);

  const handleToggle = useCallback(
    async (pressed: boolean) => {
      if (!isLoaded) return;

      // Auth guard — redirect to sign-in
      if (!isSignedIn) {
        router.push('/sign-in');
        return;
      }

      if (loading) return;

      // Optimistic update
      const previousState = saved;
      setSaved(pressed);
      setLoading(true);

      try {
        const result = await saveProblem(problemSlug);

        if (result.success) {
          setSaved(true);
          const message = result.alreadySaved
            ? 'Already in your collection.'
            : 'Saved to your collection!';
          showToast(message, 'success');
        } else {
          // Roll back optimistic state
          setSaved(previousState);
          showToast(result.error || 'Failed to save.', 'warning');
        }
      } catch {
        // Roll back on network failure
        setSaved(previousState);
        showToast('Network error. Please try again.', 'warning');
      } finally {
        setLoading(false);
      }
    },
    [isSignedIn, isLoaded, router, loading, saved, problemSlug, showToast]
  );

  return (
    <Toggle
      pressed={saved}
      onPressedChange={handleToggle}
      disabled={loading}
      aria-label={saved ? 'Unsave problem' : 'Save problem'}
      size="sm"
      className={`rounded-md px-2 py-2 transition-all duration-200 ${
        saved
          ? 'bg-[rgba(194, 65, 12, 0.09)] text-primary hover:bg-[rgba(194, 65, 12, 0.14)]'
          : 'bg-transparent text-ink-muted-48 hover:text-ink hover:bg-canvas-parchment'
      } ${className || ''}`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill={saved ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="transition-all duration-200"
      >
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
      </svg>
    </Toggle>
  );
}
