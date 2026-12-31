import Link from 'next/link';
import { ArrowUpRight, Mail } from 'lucide-react';
import SiteLogo from '@/components/SiteLogo';
import { PLAYGROUND_ENTRY_PATH } from '@/lib/playground-entry-path';

/**
 * Dynamic pilot footer shared by the /test1-theme pilot pages
 * (/problem1, /manim1, /collection1; /test1 keeps its inline original).
 * The global site footer is hidden on pilot routes via SiteChrome
 * (`hideOnPilots`), so only this footer sits at the bottom — no
 * duplicated/stacked footers. Styles live in app/test1/arclight.css
 * (.a1-footer*), which every pilot already imports.
 */
export default function PilotFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="a1-footer">
      <div className="a1-wrap">
        <div className="a1-footer-grid">
          <div className="a1-footer-brand">
            <SiteLogo kind="lockup" tone="auto" height={40} />
            <p>Coding walkthroughs for people who like the final say — thought processes, not solutions.</p>
          </div>
          <nav className="a1-footer-col" aria-label="Product">
            <h4>Product</h4>
            <ul>
              <li><Link href="/problems">Problems</Link></li>
              <li><Link href="/collections">Collections</Link></li>
              <li><Link href="/manim">Manim</Link></li>
              <li><a href={PLAYGROUND_ENTRY_PATH}>Playground</a></li>
              <li><Link href="/">Home</Link></li>
            </ul>
          </nav>
          <nav className="a1-footer-col" aria-label="Company">
            <h4>Company</h4>
            <ul>
              <li><Link href="/about">About</Link></li>
              <li><Link href="/lets-talk">Let’s Talk</Link></li>
              <li><a href="https://github.com/Yash200531" target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={13} aria-hidden="true" /></a></li>
              <li><a href="https://www.linkedin.com/in/yashy31" target="_blank" rel="noopener noreferrer">LinkedIn <ArrowUpRight size={13} aria-hidden="true" /></a></li>
            </ul>
          </nav>
          <nav className="a1-footer-col" aria-label="Account and resources">
            <h4>Account</h4>
            <ul>
              <li><Link href="/login">Log in</Link></li>
              <li><Link href="/signup">Sign up</Link></li>
              <li><Link href="/yours">Yours</Link></li>
              <li><a href="https://status.intcp.online" target="_blank" rel="noopener noreferrer">Status <ArrowUpRight size={13} aria-hidden="true" /></a></li>
              <li><a href="mailto:help@intcp.online">help@intcp.online</a></li>
            </ul>
          </nav>
        </div>
        <div className="a1-footer-bottom">
          <span>© {year} intCP. Built for people who like the final say.</span>
          <span className="a1-footer-socials">
            <a href="https://github.com/Yash200531" target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={13} aria-hidden="true" /></a>
            <a href="https://www.linkedin.com/in/yashy31" target="_blank" rel="noopener noreferrer">LinkedIn <ArrowUpRight size={13} aria-hidden="true" /></a>
            <a href="mailto:help@intcp.online"><Mail size={14} aria-hidden="true" /> Email</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
