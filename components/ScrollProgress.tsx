'use client';

import { useEffect, useState, useCallback } from 'react';

interface ScrollProgressProps {
  /** Re-measure layout changes only on the target-pair-match pilot page. */
  observeLayout?: boolean;
}

export default function ScrollProgress({ observeLayout = false }: ScrollProgressProps) {
  const [progress, setProgress] = useState(0);

  const handleScroll = useCallback(() => {
    const scrollTop = window.scrollY;
    const docHeight =
      document.documentElement.scrollHeight - window.innerHeight;

    if (docHeight <= 0) {
      setProgress(0);
      return;
    }

    const scrolled = Math.min((scrollTop / docHeight) * 100, 100);
    setProgress(scrolled);
  }, []);

  useEffect(() => {
    let ticking = false;

    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          handleScroll();
          ticking = false;
        });
        ticking = true;
      }
    };

    // Measure the initial position on the next animation frame rather than
    // synchronously scheduling a render from the effect body.
    requestAnimationFrame(onScroll);

    window.addEventListener('scroll', onScroll, { passive: true });
    if (observeLayout) window.addEventListener('resize', onScroll, { passive: true });

    // The page can gain height after its first render (for example, when
    // animation or further-reading content settles). Recompute the scroll
    // denominator on the target page when the document layout changes.
    const resizeObserver = observeLayout && typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(onScroll)
      : null;
    if (resizeObserver) {
      resizeObserver.observe(document.documentElement);
      if (document.body) resizeObserver.observe(document.body);
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (observeLayout) window.removeEventListener('resize', onScroll);
      resizeObserver?.disconnect();
    };
  }, [handleScroll, observeLayout]);

  return (
    <div
      className={`scroll-progress${observeLayout ? ' scroll-progress--target-pair-match' : ''}`}
      style={{ width: `${progress}%` }}
      role="progressbar"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Page scroll progress"
    />
  );
}
