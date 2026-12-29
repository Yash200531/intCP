'use client';

/* Shared black pill header for the /test1-theme pilots.
   Extracted from the /test1 trial pill (Arclight reference colours:
   light bar #101010 with rgb(163,163,163) links, dark bar #222 with
   rgb(176,176,176) links — see app/test1/arclight.css, scoped under
   .a1-root, which every pilot already imports).
   The intCP logo is Home (/test1, active there); Scenes, Problems
   pilot and Collections pilot link to the other pilots, and Yours
   (/yours1) appears signed-in only. Announcements stay out to match
   the reference; the live announcement component is untouched.
   Rendered only on pilot routes — the caller decides (live /yours
   does not pass the flag that shows this bar). */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Menu } from 'lucide-react';
import { useSession } from '@/components/auth/useSession';
import { authClient } from '@/lib/auth-client';
import { LogoMark } from '@/components/test1/pilotData';

const PILOT_LINKS = [
  { label: 'Scenes', href: '/manim1' },
  { label: 'Problems pilot', href: '/problem1' },
  { label: 'Collections pilot', href: '/collection1' },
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
    ? [...PILOT_LINKS, { label: 'Yours', href: '/yours1' }]
    : PILOT_LINKS;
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
        router.replace('/test1');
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
          href="/test1"
          className="a1-brand a1-test1-pill-brand"
          aria-label="intCP home"
          aria-current={activeHref === '/test1' ? 'page' : undefined}
        >
          <LogoMark /> intCP
        </Link>
        <nav className="a1-nav-links a1-test1-pill-links" aria-label="Pilots">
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
                <Link href="/yours1" role="menuitem" className="a1-test1-pill-dropdown-item" onClick={() => setProfileOpen(false)}>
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
            aria-label="Pilot menu"
            onClick={() => { setMobileMenuOpen((v) => !v); setProfileOpen(false); }}
          >
            <Menu size={19} aria-hidden="true" />
          </button>
          {mobileMenuOpen && (
            <nav className="a1-test1-pill-dropdown a1-test1-pill-mobilemenu" aria-label="Pilots menu">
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
