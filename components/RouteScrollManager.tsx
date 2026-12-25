'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// Persistent (layout-level) scroll handler for client navigations.
//
// Why: globals.css sets `scroll-behavior: smooth`, so the router's
// default scroll-to-top on a push navigation animates as a long
// glide up the old page — the main source of the jarring/jumpy feel
// between pages. On a forward push/replace to a new pathname with no
// hash target we jump to the top instantly instead; the template
// enter animation (app/template.tsx) carries the transition.
//
// Preserved exactly:
// - Back/forward (popstate): no scroll reset, so the browser/router
//   scroll restoration for history entries still works.
// - Hash targets (e.g. /problems#problems-search): no reset; the
//   browser/Next anchor scrolling (smooth) still applies.
// - Same-pathname updates (query/filter changes): untouched.
// - Initial load / hard reload: untouched.
export default function RouteScrollManager() {
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);
  const popTargetRef = useRef<string | null>(null);
  const popAtRef = useRef(0);

  useEffect(() => {
    const onPopState = () => {
      popTargetRef.current = window.location.pathname;
      popAtRef.current = Date.now();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const prev = prevPathnameRef.current;
    if (prev === pathname) return;
    prevPathnameRef.current = pathname;

    const isPop =
      popTargetRef.current === pathname && Date.now() - popAtRef.current < 5000;
    popTargetRef.current = null;
    if (isPop) return;

    if (window.location.hash) return;

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return null;
}
