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
      {/* Header */}
      <section className="bg-surface-pearl border-b border-hairline px-6 py-10">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
            Let&apos;s Talk
          </h1>
          <p className="mt-2 text-sm text-ink-muted-48">
            Share approaches, ask questions, and learn from each other.
          </p>
        </div>
      </section>

      {/* Tape X background: two crossing bands fill the whole area
          from just under the Let's Talk banner to the page bottom.
          Decorative only (aria-hidden, pointer-events-none) and
          always behind the card; the site menu/profile bar and the
          banner above stay clear of it. */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <TextLoop text="We're working on it — coming soon" separator="✦" />
        </div>

        {/* Coming soon banner — centred over the X crossing, on top
            of the bands, so Explore problems / help stay clickable */}
        <div className="relative z-10 mx-auto flex min-h-[540px] w-full max-w-2xl items-center px-6 py-14 sm:min-h-[620px] lg:min-h-[640px]">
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
