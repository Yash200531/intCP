'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import ThemeToggle from '@/components/ThemeToggle';
import SiteLogo from '@/components/SiteLogo';
import HeaderAnnouncements from '@/components/HeaderAnnouncements';
import StaggeredMenu from '@/components/reactbits/StaggeredMenu';
import { useSession } from '@/components/auth/useSession';
import { authClient } from '@/lib/auth-client';

const NAV_TABS = [
  { name: 'Home', path: '/' },
  { name: 'Problems', path: '/problems' },
  { name: 'Collections', path: '/collections' },
  { name: 'Manim', path: '/manim' },
  { name: "Let's Talk", path: '/lets-talk' },
  { name: 'About', path: '/about' },
];

// Playground is login-only and no longer a menu tab for anyone; for
// signed-in users it lives inside Yours, which takes Playground's old
// slot (right after Manim) in the menu tab list below.

// Exact social links already used in the footer/about sections.
const SOCIAL_ITEMS = [
  { label: 'GitHub', link: 'https://github.com/Yash200531' },
  { label: 'LinkedIn', link: 'https://www.linkedin.com/in/yashy31' },
  { label: 'Email', link: 'mailto:help@intcp.online' },
];


function avatarInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export default function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const session = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [announceOpen, setAnnounceOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Close the menu whenever the route changes (render-time adjustment
  // pattern — avoids an effect-triggered extra render).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMenuOpen(false);
    setAnnounceOpen(false);
  }

  // Instant menu sign-out: no confirmation step and no artificial delay.
  // The pending flag also guards against double-clicks.
  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setMenuOpen(false);
    try {
      const { error } = await authClient.signOut();
      if (error) return;
      if (
        pathname?.startsWith('/profile') ||
        pathname?.startsWith('/@') ||
        pathname?.startsWith('/yours') ||
        pathname?.startsWith('/playground')
      ) {
        router.replace('/');
      }
      router.refresh();
    } catch {
      // Leave the session state untouched if the request fails.
    } finally {
      setSigningOut(false);
    }
  }

  function isActive(href: string): boolean {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  }

  const isDark = resolvedTheme === 'dark';

  // The menu label stays 'Profile', but it opens /@username (the
  // profile page's canonical home); /profile itself only redirects
  // there. Accounts without a username yet fall back to /profile.
  const profileHandle =
    session.status === 'authenticated' && session.user
      ? session.user.displayUsername || session.user.username
      : '';
  const profileHref = profileHandle ? `/@${encodeURIComponent(profileHandle)}` : '/profile';

  // Logged-out state shows Log in / Sign up; the authenticated branch
  // shows Profile / Sign out. While the session loads, no auth items yet.
  const authMenuItems =
    session.status === 'authenticated' && session.user
      ? [
          {
            label: 'Profile',
            ariaLabel: 'Your profile',
            link: profileHref,
            current: isActive(profileHref),
          },
          {
            label: 'Sign out',
            ariaLabel: 'Sign out',
            onClick: handleSignOut,
            disabled: signingOut,
            current: false,
          },
        ]
      : session.status === 'unauthenticated'
        ? [
            {
              label: 'Log in',
              ariaLabel: 'Log in',
              link: '/login',
              current: isActive('/login'),
            },
            {
              label: 'Sign up',
              ariaLabel: 'Create an account',
              link: '/signup',
              current: isActive('/signup'),
            },
          ]
        : [];

  // Yours appears only after a successful login, in the slot the
  // Playground tab used to hold (right after Manim).
  const tabs =
    session.status === 'authenticated' && session.user
      ? [
          ...NAV_TABS.slice(0, 4),
          { name: 'Yours', path: '/yours' },
          ...NAV_TABS.slice(4),
        ]
      : NAV_TABS;

  const menuItems = [
    {
      label: 'Search problems',
      ariaLabel: 'Search problems',
      link: '/problems#problems-search',
      current: false,
    },
    ...tabs.map((tab) => ({
      label: tab.name,
      ariaLabel: tab.name,
      link: tab.path,
      current: isActive(tab.path),
    })),
    ...authMenuItems,
  ];

  return (
    // Solid header background (no backdrop blur): a backdrop-filter here
    // would become the containing block for the menu's fixed panel.
    <header className="sticky top-0 z-50 border-b border-hairline bg-canvas/90">
      <div className="mx-auto flex h-[56px] w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Logo */}
        <Link
          href="/"
          aria-label="intCP home"
          className="shrink-0 rounded-md font-display text-[15px] font-semibold tracking-tight text-ink no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <SiteLogo kind="wordmark" tone="auto" height={28} alt="" />
        </Link>

        {/* Auth state + theme toggle + StaggeredMenu toggle (all breakpoints).
            Signed-out visitors see Log in / Sign up in the bar at every
            width: a plain Log in link plus the orange Sign up pill on
            phones, the bordered-pill pair from sm up. The same links
            also live in the menu drawer. */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          <HeaderAnnouncements
            open={announceOpen}
            onOpenChange={(open) => {
              setAnnounceOpen(open);
              if (open) setMenuOpen(false);
            }}
          />
          {session.status === 'authenticated' && session.user ? (
            <Link
              href={profileHref}
              aria-label="Your profile"
              className="inline-flex h-9 items-center gap-2 rounded-pill border border-hairline bg-surface-pearl py-1 pl-1 pr-3 text-sm font-medium text-ink no-underline shadow-sm transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-white"
              >
                {avatarInitials(session.user.name)}
              </span>
              <span className="hidden max-w-[140px] truncate md:inline">{session.user.name}</span>
            </Link>
          ) : session.status === 'unauthenticated' ? (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 shrink-0 items-center whitespace-nowrap px-2 text-sm font-medium text-ink no-underline transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:rounded-pill sm:border sm:border-hairline sm:bg-surface-pearl sm:px-4 sm:shadow-sm sm:hover:border-primary"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-pill bg-primary px-3.5 text-sm font-semibold text-white no-underline shadow-sm transition-colors hover:bg-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 sm:px-4"
              >
                Sign up
              </Link>
            </>
          ) : (
            <span
              aria-hidden="true"
              className="hidden h-9 w-[150px] rounded-pill bg-canvas-parchment motion-safe:animate-pulse sm:block"
            />
          )}
          <ThemeToggle />
          <StaggeredMenu
            open={menuOpen}
            onOpenChange={(open) => {
              setMenuOpen(open);
              if (open) setAnnounceOpen(false);
            }}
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
