'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import NavShiftTabs from '@/components/NavShiftTabs';
import ThemeToggle from '@/components/ThemeToggle';

const NAV_TABS = [
  { name: 'Home', path: '/' },
  { name: 'Problems', path: '/problems' },
  { name: "Let's Talk", path: '/lets-talk' },
  { name: 'About', path: '/about' },
];

export default function Navigation() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function isActive(href: string): boolean {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  }

  return (
    <header className="sticky top-0 z-50 h-[52px] border-b border-hairline bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-full w-full max-w-container items-center justify-between px-6">
        {/* Logo */}
        <Link href="/" className="font-display font-semibold text-ink no-underline text-sm tracking-tight">
          <span>int</span>
          <span className="text-primary">CP</span>
        </Link>

        {/* Desktop — Compact Shift Tabs */}
        <div className="hidden md:flex items-center gap-3">
          <NavShiftTabs tabs={NAV_TABS} />
          <ThemeToggle />
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden flex flex-col items-center justify-center gap-1 w-8 h-8 bg-transparent border-none cursor-pointer"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
        >
          <span
            className={`block h-0.5 w-4 bg-ink transition-transform duration-200 ${
              mobileMenuOpen ? 'translate-y-[3px] rotate-45' : ''
            }`}
          />
          <span
            className={`block h-0.5 w-4 bg-ink transition-opacity duration-200 ${
              mobileMenuOpen ? 'opacity-0' : ''
            }`}
          />
          <span
            className={`block h-0.5 w-4 bg-ink transition-transform duration-200 ${
              mobileMenuOpen ? '-translate-y-[3px] -rotate-45' : ''
            }`}
          />
        </button>
      </div>

      {/* Mobile dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-[52px] left-0 right-0 bg-canvas/95 backdrop-blur-xl border-b border-hairline z-40 animate-[slideDown_200ms_ease]">
          <ul className="flex flex-col list-none m-0 p-3 gap-1">
            {NAV_TABS.map((tab) => (
              <li key={tab.path}>
                <Link
                  href={tab.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors duration-150 no-underline ${
                    isActive(tab.path)
                      ? 'text-ink bg-canvas-parchment'
                      : 'text-ink-muted-48 hover:text-ink hover:bg-canvas-parchment'
                  }`}
                >
                  {tab.name}
                </Link>
              </li>
            ))}
            <li className="mt-2 px-3 flex items-center">
              <ThemeToggle />
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
