'use client';

/* Shared black pill header for the default pages (/, /problems,
   /manim, /collections, /yours — promoted from the /test1-theme
   pilots). Arclight reference colours: light bar #101010 with
   rgb(163,163,163) links, dark bar #222 with rgb(176,176,176) links
   — see app/test1/arclight.css, scoped under .a1-root, which every
   default page already imports.
   The intCP logo is Home (/); Scenes, Problems and Collections link
   to the default pages, and Yours appears signed-in only. The live
   announcement entry (megaphone) sits in the pill for signed-in
   users; its panel drops below the pill and follows the pilot theme
   tokens via scoped CSS in arclight.css. */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Menu } from 'lucide-react';
import { useSession } from '@/components/auth/useSession';
import { authClient } from '@/lib/auth-client';
import SiteLogo from '@/components/SiteLogo';
import HeaderAnnouncements from '@/components/HeaderAnnouncements';

const PILOT_LINKS = [
  { label: 'Scenes', href: '/manim' },
  { label: 'Problems', href: '/problems' },
  { label: 'Collections', href: '/collections' },
];

function avatarInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export default function PilotPillNav({ currentHref }: { currentHref?: string }) {
  const [announceOpen, setAnnounceOpen] = useState(false);
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  /* Dropdowns close on Escape or a press outside their wrap. */
  useEffect(() => {
    if (!profileOpen && !mobileMenuOpen) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (profileOpen && profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileOpen(false);
      }
      if (mobileMenuOpen && mobileMenuRef.current && !mobileMenuRef.current.contains(target)) {
        setMobileMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [profileOpen, mobileMenuOpen]);

  const isAuthenticated = session.status === 'authenticated' && session.user !== null;
  const profileHandle = isAuthenticated
    ? session.user.displayUsername || session.user.username
    : '';
  const profileHref = profileHandle ? `/@${encodeURIComponent(profileHandle)}` : '/profile';
  const pillLinks = isAuthenticated
    ? [...PILOT_LINKS, { label: 'Yours', href: '/yours' }]
    : PILOT_LINKS;

  // Close the announcement box (and menus) whenever the route changes.
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setAnnounceOpen(false);
    setProfileOpen(false);
    setMobileMenuOpen(false);
  }
  const activeHref = currentHref ?? pathname ?? '';

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setProfileOpen(false);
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

  return (
    <div className="a1-nav-shell a1-nav-shell--test1-pill">
      <header className="a1-nav a1-nav--test1-pill">
        <Link
          href="/"
          className="a1-brand a1-test1-pill-brand"
          aria-label="intCP home"
          aria-current={activeHref === '/' ? 'page' : undefined}
        >
          <SiteLogo kind="wordmark" tone="white" height={30} alt="" />
        </Link>
        <span className="a1-pill-announce">
          <HeaderAnnouncements
            open={announceOpen}
            onOpenChange={(open) => {
              setAnnounceOpen(open);
              if (open) { setProfileOpen(false); setMobileMenuOpen(false); }
            }}
          />
        </span>
        <nav className="a1-nav-links a1-test1-pill-links" aria-label="Primary">
          {pillLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={
                item.href === activeHref
                  ? 'a1-nav-link a1-test1-pill-link a1-test1-pill-link-active'
                  : 'a1-nav-link a1-test1-pill-link'
              }
              aria-current={item.href === activeHref ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        {session.status === 'unauthenticated' ? (
          <>
            <Link href="/login" className="a1-nav-login a1-test1-pill-login">Log in</Link>
            <Link href="/signup" className="a1-nav-cta a1-test1-pill-cta">Get started</Link>
          </>
        ) : isAuthenticated ? (
          <div className="a1-test1-pill-menuwrap" ref={profileMenuRef}>
            <button
              type="button"
              className="a1-test1-pill-profile"
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              aria-label="Your profile menu"
              onClick={() => { setProfileOpen((v) => !v); setMobileMenuOpen(false); }}
            >
              <span aria-hidden="true" className="a1-test1-pill-avatar">
                {avatarInitials(session.user.name)}
              </span>
              <span className="a1-test1-pill-profile-name">{session.user.name}</span>
              <ChevronDown size={15} aria-hidden="true" />
            </button>
            {profileOpen && (
              <div className="a1-test1-pill-dropdown" role="menu" aria-label="Profile">
                <Link href={profileHref} role="menuitem" className="a1-test1-pill-dropdown-item" onClick={() => setProfileOpen(false)}>
                  Profile
                </Link>
                <Link href="/yours" role="menuitem" className="a1-test1-pill-dropdown-item" onClick={() => setProfileOpen(false)}>
                  Yours
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  className="a1-test1-pill-dropdown-item"
                  disabled={signingOut}
                  onClick={handleSignOut}
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        ) : (
          <span aria-hidden="true" className="a1-test1-pill-auth-loading" />
        )}
        <div className="a1-test1-pill-menuwrap a1-test1-pill-mobilewrap" ref={mobileMenuRef}>
          <button
            type="button"
            className="a1-test1-pill-mobilebtn"
            aria-haspopup="menu"
            aria-expanded={mobileMenuOpen}
            aria-label="Menu"
            onClick={() => { setMobileMenuOpen((v) => !v); setProfileOpen(false); }}
          >
            <Menu size={19} aria-hidden="true" />
          </button>
          {mobileMenuOpen && (
            <nav className="a1-test1-pill-dropdown a1-test1-pill-mobilemenu" aria-label="Main menu">
              {pillLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="a1-test1-pill-dropdown-item a1-test1-pill-mobilelink"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={item.href === activeHref ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              ))}
              {!isAuthenticated && session.status === 'unauthenticated' && (
                <>
                  <Link href="/login" className="a1-test1-pill-dropdown-item a1-test1-pill-mobilelink" onClick={() => setMobileMenuOpen(false)}>
                    Log in
                  </Link>
                  <Link href="/signup" className="a1-test1-pill-dropdown-item a1-test1-pill-mobilelink" onClick={() => setMobileMenuOpen(false)}>
                    Get started
                  </Link>
                </>
              )}
            </nav>
          )}
        </div>
      </header>
    </div>
  );
}
