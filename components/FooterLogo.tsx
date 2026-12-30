'use client';

/* Footer intCP logo (v4): a quiet scroll-into-view reveal plus a
   one-time white shine sweep as it enters, and the same sweep on
   hover. Brand artwork is the shared SiteLogo lockup; the sweep is a
   translucent white gradient — subtle
   in both themes. Transform/opacity only, content box never
   changes, so there is no layout shift. Content renders fully
   visible without JS and under prefers-reduced-motion (the hidden
   start state is applied in a layout effect, before paint, only
   when motion is allowed — same direct-DOM pattern as FadeContent,
   no React state). */

import { useLayoutEffect, useRef } from 'react';
import styles from './FooterLogo.module.css';
import SiteLogo from '@/components/SiteLogo';

export default function FooterLogo() {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    el.classList.add(styles.logoPre);
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        el.classList.remove(styles.logoPre);
        el.classList.add(styles.logoShown);
        observer.disconnect();
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={ref} data-footer-logo className={styles.logo}>
      <SiteLogo kind="lockup" tone="auto" height={36} />
    </span>
  );
}
