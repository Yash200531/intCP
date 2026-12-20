'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import NavShiftTabs from '@/components/NavShiftTabs';
import ThemeToggle from '@/components/ThemeToggle';

const NAV_TABS = [
  { name: 'Home', path: '/' },
  { name: 'Problems', path: '/problems' },
  { name: 'Collections', path: '/collections' },
  { name: 'Manim', path: '/manim' },
  { name: 'Playground', path: '/playground' },
  { name: "Let's Talk", path: '/lets-talk' },
  { name: 'About', path: '/about' },
];

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="shrink-0">
      <path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  );
}

export default function Navigation() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close the mobile menu whenever the route changes (render-time
  // adjustment pattern — avoids an effect-triggered extra render).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileMenuOpen(false);
  }

  function isActive(href: string): boolean {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-canvas/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[56px] w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Logo */}
        <Link
          href="/"
          aria-label="intCP home"
          className="rounded-md font-display text-[15px] font-semibold tracking-tight text-ink no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span>int</span>
          <span className="text-primary">CP</span>
        </Link>

        {/* Desktop: search affordance + nav + theme */}
        <div className="hidden items-center gap-2 md:flex lg:gap-3">
          <Link
            href="/problems#problems-search"
            aria-label="Search problems"
            className="hidden items-center gap-2 rounded-full border border-hairline bg-canvas-parchment/70 py-1.5 pl-3 pr-4 text-[13px] text-ink-muted-48 no-underline transition-colors hover:border-primary/40 hover:text-ink-muted-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:inline-flex"
          >
            <SearchIcon />
            <span>Search problems</span>
          </Link>
          <NavShiftTabs tabs={NAV_TABS} />
          <span className="h-5 w-px bg-hairline" aria-hidden="true" />
          <ThemeToggle />
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          className="flex h-9 w-9 flex-col items-center justify-center gap-1 rounded-md bg-transparent border-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 md:hidden"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-menu"
        >
          <span className={`block h-0.5 w-4 bg-ink transition-transform duration-200 ${mobileMenuOpen ? 'translate-y-[3px] rotate-45' : ''}`} />
          <span className={`block h-0.5 w-4 bg-ink transition-opacity duration-200 ${mobileMenuOpen ? 'opacity-0' : ''}`} />
          <span className={`block h-0.5 w-4 bg-ink transition-transform duration-200 ${mobileMenuOpen ? '-translate-y-[3px] -rotate-45' : ''}`} />
        </button>
      </div>

      {/* Mobile dropdown */}
      {mobileMenuOpen && (
        <div id="mobile-nav-menu" className="absolute left-0 right-0 top-full z-40 border-b border-hairline bg-canvas/95 backdrop-blur-xl md:hidden">
          <ul className="m-0 flex list-none flex-col gap-1 p-3">
            <li>
              <Link
                href="/problems#problems-search"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-ink-muted-80 no-underline transition-colors hover:bg-canvas-parchment hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <SearchIcon />
                Search problems
              </Link>
            </li>
            {NAV_TABS.map((tab) => (
              <li key={tab.path}>
                <Link
                  href={tab.path}
                  aria-current={isActive(tab.path) ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                    isActive(tab.path)
                      ? 'bg-canvas-parchment text-ink'
                      : 'text-ink-muted-48 hover:bg-canvas-parchment hover:text-ink'
                  }`}
                >
                  {tab.name}
                </Link>
              </li>
            ))}
            <li className="mt-2 flex items-center px-3">
              <ThemeToggle />
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
