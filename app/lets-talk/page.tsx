import type { Metadata } from 'next';
import Link from 'next/link';
import TextLoop from '@/components/reactbits/TextLoop';

export const metadata: Metadata = {
  title: "Let's Talk — intCP",
  description: 'A preview of intCP’s upcoming community space for sharing approaches, asking questions, and learning together.',
};

export default function LetsTalkPage() {
  return (
    <main className="min-h-screen bg-canvas-parchment/60">
      {/* Tall tape X behind the whole page area, starting right
          under the site menu/profile bar. Decorative only
          (aria-hidden, pointer-events-none); the header above
          stays clear of it. The coming-soon card overrides the
          old upper Let's Talk banner: it sits at the top of
          this area, on top of the bands, instead of over the
          X crossing in the middle, so Explore problems / help
          stay visible and clickable while the crossing below
          the card stays uncovered. */}
      <section className="relative min-h-[540px] overflow-hidden sm:min-h-[620px] lg:min-h-[640px]">
        <div className="pointer-events-none absolute inset-0">
          <TextLoop text="We're working on it — coming soon" separator="✦" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-2xl px-6 pt-10 sm:pt-12">
          <h1 className="sr-only">Let&apos;s Talk</h1>
          <div
            role="note"
            aria-label="Coming soon"
            className="w-full rounded-xl border-l-[3px] border border-hairline border-l-primary bg-surface-pearl p-6 text-center shadow-sm sm:text-left"
          >
            <h2 className="text-lg font-semibold text-ink">
              We&apos;re working on this — Let&apos;s Talk is coming soon
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted-80">
              We&apos;re building it properly so it actually works for you. Till
              then, explore the problems page and stay tuned!
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/problems"
                className="inline-flex items-center rounded-pill border border-primary bg-primary px-4 py-2 text-sm font-medium text-white no-underline transition-colors hover:bg-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
              >
                Explore problems
              </Link>
              <a
                href="mailto:help@intcp.online"
                className="inline-flex items-center rounded-pill border border-hairline bg-canvas px-4 py-2 text-sm font-medium text-ink no-underline transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                help@intcp.online
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
