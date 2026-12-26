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

      {/* Tape loop strip - full page width below the header (never
          over the menu/profile bar), decorative; the card below
          says it in words and stays fully clickable */}
      <section className="w-full pt-8">
        <TextLoop text="We're working on it — coming soon" separator="✦" />
      </section>

      {/* Coming soon banner */}
      <section className="mx-auto max-w-2xl px-6 pt-8">
        <div
          role="note"
          aria-label="Coming soon"
          className="rounded-xl border-l-[3px] border border-hairline border-l-primary bg-surface-pearl p-6 text-center shadow-sm sm:text-left"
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
      </section>

      {/* Honest empty state — discussions are not live yet */}
      <section className="mx-auto max-w-2xl px-6 py-8">
        <div className="docs-card p-8 text-center">
          <p className="text-base font-medium text-ink">No discussions yet</p>
          <p className="mt-1 text-sm text-ink-muted-48">
            Posting, replies and votes aren&apos;t live yet — they&apos;ll
            arrive with the full launch.
          </p>
        </div>
      </section>
    </main>
  );
}
