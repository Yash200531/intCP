'use client';

/**
 * SiteField — sitewide pass (25 Dec 2026).
 *
 * Reuses the homepage's own-code HomeField constellation behind every
 * interior route, so the whole site shares the homepage's pattern
 * field instead of only the home scroll journey. Home keeps its own
 * instance (with the journey/progress-rail wiring), so this renders
 * nothing on '/'.
 *
 * Calmer on the playground and the four subject landings: those
 * routes already carry their own animated surfaces (editors, the OS
 * desktop, the CN request graph, the DBMS engine, the Python
 * notebook), and their unique worlds stay the focus — the shared
 * field only tints the page margins behind them.
 *
 * Everything else — node caps, DPR budgets, ~30fps on small screens,
 * pause when the tab is hidden, one static frame under
 * prefers-reduced-motion, token colours — is inherited unchanged
 * from HomeField. Content sits above it: the root layout gives
 * `main` and the footer `relative z-10`, exactly like the homepage
 * content wrapper. Reversible: remove it from app/layout.tsx.
 */

import { usePathname } from 'next/navigation';
import HomeField from '@/components/home/HomeField';

const CALM_PREFIXES = [
  '/playground',
  '/collections/operating-system',
  '/collections/computer-network',
  '/collections/dbms',
  '/collections/python',
];

export default function SiteField() {
  const pathname = usePathname();
  if (!pathname || pathname === '/') return null;

  const calm = CALM_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  return (
    <div
      aria-hidden="true"
      data-site-field
      className={`pointer-events-none fixed inset-0 z-0 ${calm ? 'opacity-40' : 'opacity-60'}`}
    >
      <HomeField />
    </div>
  );
}
