"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Renders intCP site chrome (header/footer/cookie banner) everywhere except
 * the temporary standalone demo subtree under /projects, which brings its
 * own Oak & Loom sidebar/topbar and must not carry the intCP header.
 */
export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/projects")) return null;
  return <>{children}</>;
}
