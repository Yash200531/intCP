"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Renders intCP site chrome (header/footer/cookie banner) everywhere except
 * the temporary standalone demo subtree under /projects, which brings its
 * own Oak & Loom sidebar/topbar and must not carry the intCP header.
 *
 * With `hideOnPilots`, the wrapped chrome is also skipped on the /test1-theme
 * pilot pages (/test1, /problem1, /manim1, /collection1, /yours1) and live /yours
 * (promoted from the pilot, same component), which bring their
 * own dynamic pilot footer — used for the global Footer only, so pilot
 * pages never show two stacked footers. Live pages are unaffected.
 *
 * `hideOnPaths` skips the wrapped chrome on the listed exact routes only
 * (the pilot routes for the Navigation, whose shared black pill header
 * replaces the old upper header there). Live /yours is deliberately not
 * listed: it keeps the old header, only its /yours1 alias gets the pill.
 */
const PILOT_PATHS = ["/test1", "/problem1", "/manim1", "/collection1", "/yours1", "/yours"];

export default function SiteChrome({
  children,
  hideOnPilots = false,
  hideOnPaths,
}: {
  children: ReactNode;
  hideOnPilots?: boolean;
  /** Exact pilot-trial routes where this chrome is skipped (e.g. /test1 only). */
  hideOnPaths?: readonly string[];
}) {
  const pathname = usePathname();
  if (pathname?.startsWith("/projects")) return null;
  if (
    hideOnPilots &&
    pathname &&
    PILOT_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  )
    return null;
  if (
    hideOnPaths &&
    pathname &&
    hideOnPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  )
    return null;
  return <>{children}</>;
}
