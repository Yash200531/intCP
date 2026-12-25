'use client';

/**
 * JourneyScrub — tiny scroll-scrub writer for the homepage journey
 * layer (25 Dec 2026 dotted-background correction).
 *
 * This replaces the old HomeField canvas: there is no animated
 * constellation/canvas background anywhere on the site now. The
 * homepage background is the static dotted body field from
 * globals.css. All this component does is keep the --journey
 * variable (0 at the top, 1 at the footer) on [data-home-journey]
 * up to date so the progress rail fill and the tiny transform-only
 * parallax on ghost words / floating tokens keep working smoothly.
 *
 * rAF-throttled, passive listeners, transform-only consumers in CSS,
 * and a complete no-op under prefers-reduced-motion (the variable
 * simply stays at 0 and every decorative layer sits still).
 */

import { useEffect } from 'react';

export default function JourneyScrub() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const el = document.querySelector<HTMLElement>('[data-home-journey]');
    if (!el) return;

    let raf = 0;
    let ticking = false;

    const update = () => {
      ticking = false;
      const doc = document.documentElement;
      const span = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / span));
      el.style.setProperty('--journey', progress.toFixed(4));
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        raf = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return null;
}
