import type { CSSProperties } from 'react';
import Link from 'next/link';
import { KeyRound } from 'lucide-react';

/**
 * 419 Page Expired — shown when a signed-in user opens /playground
 * directly (typed URL, bookmark, another profile) or with a missing,
 * expired or tampered entry pass. Recreates Yash's reference artwork
 * (dark retro scene, cream browser window, red pixel 419, purple grid
 * floor) as a real page: the only way in is the Playground button in
 * /yours, which mints a fresh signed pass via
 * /yours/playground-entry. Guests never see this — they get the
 * login redirect in app/playground/page.tsx.
 *
 * Headerless by design (Yash, 31 Dec 2026): no pill, no site header —
 * the scene fills the page like the reference artwork, and the only
 * way back is the in-page Go to Yours button. The plain
 * .intcp-error-page marker below is what SiteChrome looks for to hide
 * the global layout header/footer on error screens; it renders no
 * UI of its own.
 */

const GRID_LINES =
  'linear-gradient(to right, rgba(196,60,214,0.85) 1.5px, transparent 1.5px), linear-gradient(to bottom, rgba(196,60,214,0.85) 1.5px, transparent 1.5px)';

function WireSphere() {
  return (
    <svg viewBox="0 0 200 150" className="h-full w-full" fill="none" stroke="#b9b4d8" strokeWidth="1.4" aria-hidden="true">
      <ellipse cx="100" cy="75" rx="96" ry="70" />
      <ellipse cx="100" cy="75" rx="62" ry="70" />
      <ellipse cx="100" cy="75" rx="28" ry="70" />
      <ellipse cx="100" cy="75" rx="96" ry="34" />
      <ellipse cx="100" cy="75" rx="96" ry="10" />
      <line x1="4" y1="75" x2="196" y2="75" />
    </svg>
  );
}

function WireCube() {
  return (
    <svg viewBox="0 0 120 110" className="h-full w-full" fill="none" stroke="#a78bfa" strokeWidth="1.4" aria-hidden="true">
      <polygon points="60,6 108,34 108,82 60,104 12,82 12,34" />
      <polyline points="60,6 60,58 12,34" />
      <polyline points="60,58 108,34" />
      <polyline points="60,58 60,104" />
    </svg>
  );
}

function Zigzag({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 96 24" className="h-full w-full" fill="none" stroke={color} strokeWidth="4" strokeLinejoin="round" aria-hidden="true">
      <polyline points="2,20 14,4 26,20 38,4 50,20 62,4 74,20 86,4 94,16" />
    </svg>
  );
}

function Dot({ className, style }: { className: string; style: CSSProperties }) {
  return <span aria-hidden="true" className={`absolute rounded-full ${className}`} style={style} />;
}

export default function PlaygroundExpired419() {
  return (
    <div className="intcp-error-page">
      <section
        aria-label="419 Page Expired"
        className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden px-4 py-20"
        style={{
          background:
            'radial-gradient(1100px 620px at 50% -10%, #2b2d3a 0%, #1f212a 52%, #16171e 100%)',
        }}
      >
        <h1 className="sr-only">419 Page Expired</h1>

        {/* scattered retro shapes and dots */}
        <div aria-hidden="true" className="absolute right-[4%] top-16 hidden w-52 rotate-12 opacity-80 md:block">
          <WireSphere />
        </div>
        <div aria-hidden="true" className="absolute left-[4%] top-24 hidden w-32 -rotate-6 opacity-70 md:block">
          <WireCube />
        </div>
        <div aria-hidden="true" className="absolute bottom-[34%] left-[7%] hidden w-24 md:block">
          <Zigzag color="#f2c230" />
        </div>
        <div aria-hidden="true" className="absolute right-[9%] top-[46%] hidden w-20 md:block">
          <Zigzag color="#2dd4bf" />
        </div>
        <Dot className="" style={{ width: 10, height: 10, background: '#ef4444', top: '14%', right: '34%' }} />
        <Dot className="" style={{ width: 8, height: 8, background: '#2dd4bf', top: '22%', left: '16%' }} />
        <Dot className="" style={{ width: 12, height: 12, background: '#f472b6', top: '58%', left: '8%' }} />
        <Dot className="" style={{ width: 9, height: 9, background: '#facc15', top: '30%', right: '12%' }} />
        <Dot className="" style={{ width: 7, height: 7, background: '#2dd4bf', top: '66%', right: '20%' }} />
        <Dot className="" style={{ width: 8, height: 8, background: '#e879f9', top: '20%', left: '38%' }} />
        <Dot className="" style={{ width: 6, height: 6, background: '#facc15', top: '12%', left: '24%' }} />
        <Dot className="" style={{ width: 6, height: 6, background: '#ef4444', top: '54%', right: '30%' }} />

        {/* the cream retro window */}
        <div className="relative z-10 w-[min(94vw,620px)] rounded-[10px] bg-[#efe6d0] p-[10px] shadow-[0_36px_90px_rgba(0,0,0,0.6)] ring-1 ring-black/50">
          <div className="flex items-center justify-between px-1 pb-2 pt-0.5" aria-hidden="true">
            <span className="flex gap-1.5">
              <span className="block h-[10px] w-[10px] border border-[#8a7f63]" />
              <span className="block h-[10px] w-[10px] border border-[#8a7f63]" />
              <span className="block h-[10px] w-[10px] border border-[#8a7f63]" />
            </span>
            <span className="flex items-center gap-2 text-[#6b6250]">
              <span className="block h-[10px] w-[10px] border border-[#8a7f63]" />
              <span className="block h-[10px] w-[10px] border border-[#8a7f63]" />
              <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M2 2 L10 10 M10 2 L2 10" />
              </svg>
            </span>
          </div>

          <div className="relative overflow-hidden rounded-[4px] bg-[#232531] px-6 py-9 text-center sm:px-10 sm:py-11">
            <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
              <span
                aria-hidden="true"
                className="font-mono font-black leading-none text-[#e83a2a]"
                style={{ fontSize: 'clamp(4.2rem, 15vw, 7.5rem)', textShadow: '4px 4px 0 rgba(0,0,0,0.45)' }}
              >
                419
              </span>
              <span className="text-left">
                <span aria-hidden="true" className="mb-1 flex items-center gap-1.5 text-[#e83a2a]">
                  <KeyRound size={20} className="-rotate-12" />
                  <KeyRound size={15} className="rotate-6" />
                </span>
                <span aria-hidden="true" className="block font-serif text-3xl leading-[1.05] text-[#e86a5e] sm:text-4xl">
                  Page
                  <span className="block">Expired</span>
                </span>
              </span>
            </div>
            <p className="mx-auto mt-6 max-w-[42ch] text-sm leading-relaxed text-white/65 sm:text-[15px]">
              This playground pass has expired — or the playground was opened directly.
              Head to Yours and tap <strong className="text-white/85">Playground</strong> to come back in.
            </p>
            <Link
              href="/yours"
              className="mt-7 inline-flex min-h-11 items-center justify-center rounded-pill bg-[#efe6d0] px-7 py-3 text-sm font-bold uppercase tracking-[0.14em] text-[#232531] no-underline transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              Go to Yours
            </Link>
          </div>
        </div>

        {/* purple perspective grid floor */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[26vh] overflow-hidden">
          <div
            className="absolute inset-x-[-25%] bottom-[-30%] h-[240%]"
            style={{
              backgroundImage: GRID_LINES,
              backgroundSize: '46px 30px',
              transform: 'perspective(340px) rotateX(62deg)',
              transformOrigin: 'bottom center',
              maskImage: 'linear-gradient(to top, black 45%, transparent 96%)',
              WebkitMaskImage: 'linear-gradient(to top, black 45%, transparent 96%)',
            }}
          />
        </div>
      </section>
    </div>
  );
}
