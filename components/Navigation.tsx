'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import ThemeToggle from '@/components/ThemeToggle';
import StaggeredMenu from '@/components/reactbits/StaggeredMenu';

const NAV_TABS = [
  { name: 'Home', path: '/' },
  { name: 'Problems', path: '/problems' },
  { name: 'Collections', path: '/collections' },
  { name: 'Manim', path: '/manim' },
  { name: 'Playground', path: '/playground' },
  { name: "Let's Talk", path: '/lets-talk' },
  { name: 'About', path: '/about' },
];

// Exact social links already used in the footer/about sections.
const SOCIAL_ITEMS = [
  { label: 'GitHub', link: 'https://github.com/Yash200531' },
  { label: 'LinkedIn', link: 'https://www.linkedin.com/in/yashy31' },
  { label: 'Email', link: 'mailto:yashsendit@gmail.com' },
];

export default function Navigation() {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the menu whenever the route changes (render-time adjustment
  // pattern — avoids an effect-triggered extra render).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMenuOpen(false);
  }

  function isActive(href: string): boolean {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  }

  const isDark = resolvedTheme === 'dark';

  const menuItems = [
    {
      label: 'Search problems',
      ariaLabel: 'Search problems',
      link: '/problems#problems-search',
      current: false,
    },
    ...NAV_TABS.map((tab) => ({
      label: tab.name,
      ariaLabel: tab.name,
      link: tab.path,
      current: isActive(tab.path),
    })),
  ];

  return (
    // Solid header background (no backdrop blur): a backdrop-filter here
    // would become the containing block for the menu's fixed panel.
    <header className="sticky top-0 z-50 border-b border-hairline bg-canvas">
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

        {/* Theme toggle + StaggeredMenu toggle (all breakpoints) */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          <ThemeToggle />
          <StaggeredMenu
            open={menuOpen}
            onOpenChange={setMenuOpen}
            items={menuItems}
            socialItems={SOCIAL_ITEMS}
            colors={['var(--primary-focus)', 'var(--primary)']}
            accentColor="var(--primary)"
            menuButtonColor={isDark ? '#f2e9de' : '#2c2620'}
            openMenuButtonColor={isDark ? '#f5a575' : '#c2410c'}
          />
        </div>
      </div>
    </header>
  );
}
