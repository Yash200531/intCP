"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Renders intCP site chrome (header/footer/cookie banner) everywhere except
 * the temporary standalone demo subtree under /projects, which brings its
 * own Oak & Loom sidebar/topbar and must not carry the intCP header.
 *
 * With `hideOnPilots`, the wrapped chrome is also skipped on the /test1-theme
 * pilot pages (/test1, /problem1, /manim1, /collection1, /yours1, /problems1) and
 * live /yours (promoted from the pilot, same component), which bring their
 * own dynamic pilot footer — used for the global Footer only, so pilot
 * pages never show two stacked footers. Live pages are unaffected.
 */
const PILOT_PATHS = ["/test1", "/problem1", "/manim1", "/collection1", "/yours1", "/yours", "/problems1"];

export default function SiteChrome({
  children,
  hideOnPilots = false,
}: {
  children: ReactNode;
  hideOnPilots?: boolean;
}) {
  const pathname = usePathname();
  if (pathname?.startsWith("/projects")) return null;
  if (
    hideOnPilots &&
    pathname &&
    PILOT_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  )
    return null;
  return <>{children}</>;
}
