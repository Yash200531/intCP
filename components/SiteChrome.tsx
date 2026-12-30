"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Renders intCP site chrome (header/footer/cookie banner) everywhere except
 * the temporary standalone demo subtree under /projects, which brings its
 * own Oak & Loom sidebar/topbar and must not carry the intCP header.
 *
 * `hideOnPaths` skips the wrapped chrome on the listed routes and their
 * subpaths. `hideOnExactPaths` skips it only on exact path matches — used
 * for the default pages that now render the shared black pill header and
 * dynamic pilot footer themselves (/, /problems, /manim, /collections,
 * /yours): exact matching keeps the old header/footer on walkthrough
 * pages under /problems/[slug], which keep their judged theme.
 */
export default function SiteChrome({
  children,
  hideOnPaths,
  hideOnExactPaths,
}: {
  children: ReactNode;
  hideOnPaths?: readonly string[];
  /** Exact routes where this chrome is skipped (no subpath matching). */
  hideOnExactPaths?: readonly string[];
}) {
  const pathname = usePathname();
  if (pathname?.startsWith("/projects")) return null;
  if (
    hideOnPaths &&
    pathname &&
    hideOnPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  )
    return null;
  if (hideOnExactPaths && pathname && hideOnExactPaths.includes(pathname))
    return null;
  return <>{children}</>;
}
