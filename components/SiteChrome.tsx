"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

/**
 * Renders intCP site chrome (header/footer/cookie banner) everywhere except
 * the temporary standalone demo subtree under /projects, which brings its
 * own Oak & Loom sidebar/topbar and must not carry the intCP header.
 *
 * `hideOnPaths` skips the wrapped chrome on the listed routes and their
 * subpaths. `hideOnExactPaths` skips it only on exact path matches — used
 * for the default pages that now render the shared black pill header and
 * dynamic pilot footer themselves (/, /problems, /manim, /collections,
 * /yours). `hideOnProblemSlugPaths` additionally skips the wrapped chrome
 * on walkthrough pages (/problems/[slug]) — used for the old Navigation
 * header only, which those pages replace with the shared pill header;
 * their footer stays untouched.
 */
export default function SiteChrome({
  children,
  hideOnPaths,
  hideOnExactPaths,
  hideOnProblemSlugPaths = false,
  hideWhenErrorPage = false,
}: {
  children: ReactNode;
  hideOnPaths?: readonly string[];
  /** Exact routes where this chrome is skipped (no subpath matching). */
  hideOnExactPaths?: readonly string[];
  /** Skip on walkthrough pages (/problems/[slug], one slug segment). */
  hideOnProblemSlugPaths?: boolean;
  /** Remove layout chrome on framework 404/403 screens after hydration. */
  hideWhenErrorPage?: boolean;
}) {
  const pathname = usePathname();
  const [isErrorPage, setIsErrorPage] = useState(false);

  useEffect(() => {
    if (!hideWhenErrorPage) return;
    const sync = () => setIsErrorPage(Boolean(document.querySelector('.intcp-error-page')));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [hideWhenErrorPage]);
  if (hideWhenErrorPage && isErrorPage) return null;
  if (pathname?.startsWith("/projects")) return null;
  if (
    hideOnPaths &&
    pathname &&
    hideOnPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  )
    return null;
  if (hideOnExactPaths && pathname && hideOnExactPaths.includes(pathname))
    return null;
  if (
    hideOnProblemSlugPaths &&
    pathname &&
    /^\/problems\/[^/]+\/?$/.test(pathname)
  )
    return null;
  return <>{children}</>;
}
