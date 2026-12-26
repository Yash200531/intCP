'use client';

import Link from 'next/link';
import FooterLogo from '@/components/FooterLogo';
import { useSession } from '@/components/auth/useSession';

const INTERNAL_LINKS = [
  { name: 'Home', href: '/' },
  { name: 'Problems', href: '/problems' },
  { name: 'Collections', href: '/collections' },
  { name: 'Manim', href: '/manim' },
  { name: "Let's Talk", href: '/lets-talk' },
  { name: 'About', href: '/about' },
];

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const session = useSession();

  // Playground is login-only and lives inside Yours now: no Playground
  // link for anyone here, and Yours appears only after a successful
  // login, in Playground's old slot (right after Manim).
  const links =
    session.status === 'authenticated' && session.user
      ? [
          ...INTERNAL_LINKS.slice(0, 4),
          { name: 'Yours', href: '/yours' },
          ...INTERNAL_LINKS.slice(4),
        ]
      : INTERNAL_LINKS;

  return (
    <footer className="relative z-10 border-t border-hairline bg-canvas-parchment/60">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <p className="m-0 text-xs leading-relaxed text-ink-muted-80">
          <span className="font-semibold text-ink">
            <FooterLogo />
          </span>
          &nbsp; Built with curiosity and consistency. &copy; {currentYear} intCP
        </p>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <ul className="m-0 flex flex-wrap items-center gap-x-5 gap-y-2 p-0 list-none">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded text-xs text-ink-muted-80 no-underline transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
          <span className="hidden h-4 w-px bg-hairline sm:block" aria-hidden="true" />
          <ul className="m-0 flex items-center gap-5 p-0 list-none">
            <li>
              <a href="https://github.com/Yash200531" target="_blank" rel="noopener noreferrer" aria-label="Yash on GitHub" className="rounded text-xs text-ink-muted-80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                GitHub
              </a>
            </li>
            <li>
              <a href="https://www.linkedin.com/in/yashy31" target="_blank" rel="noopener noreferrer" aria-label="Yash on LinkedIn" className="rounded text-xs text-ink-muted-80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                LinkedIn
              </a>
            </li>
            <li>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('intcp:open-cookie-settings'))}
                aria-label="Open cookie settings"
                className="cursor-pointer rounded text-xs text-ink-muted-80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                Cookie settings
              </button>
            </li>
            <li>
              <a href="mailto:help@intcp.online" aria-label="Email help@intcp.online" className="rounded text-xs text-ink-muted-80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                Email
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
