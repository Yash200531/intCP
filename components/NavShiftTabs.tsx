'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';

interface NavTab {
  name: string;
  path: string;
  authRequired?: boolean;
}

interface NavShiftTabsProps {
  tabs: NavTab[];
}

function getActiveIndex(pathname: string, tabs: NavTab[]): number {
  const exactIdx = tabs.findIndex((t) => t.path === pathname);
  if (exactIdx !== -1) return exactIdx;

  for (let i = tabs.length - 1; i >= 0; i--) {
    if (tabs[i].path !== '/' && pathname.startsWith(tabs[i].path)) {
      return i;
    }
  }

  return 0;
}

export default function NavShiftTabs({ tabs }: NavShiftTabsProps) {
  const pathname = usePathname();
  const activeIndex = useMemo(() => getActiveIndex(pathname, tabs), [pathname, tabs]);

  return (
    <nav aria-label="Main navigation" className="flex items-center gap-1">
      {tabs.map((tab, index) => {
        const isActive = activeIndex === index;

        return (
          <Link
            key={tab.path}
            href={tab.path}
            aria-current={isActive ? 'page' : undefined}
            className="relative no-underline rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <motion.span
              className={`relative z-10 flex items-center justify-center rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-200 ${
                isActive
                  ? 'text-ink'
                  : 'text-ink-muted-48 hover:text-ink-muted-80'
              }`}
              whileTap={{ scale: 0.97 }}
            >
              {tab.name}
            </motion.span>

            {isActive && (
              <motion.span
                layoutId="nav-shift-indicator"
                className="absolute inset-0 rounded-md border border-hairline bg-canvas-parchment"
                style={{ zIndex: 0 }}
                transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }}
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
