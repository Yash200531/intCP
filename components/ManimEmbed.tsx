import Link from 'next/link';
import { getManimByProblemSlug } from '@/lib/manim';

/**
 * The Manim intuition video for a walkthrough, shown above the written steps.
 * It complements — never replaces — the step-by-step interactive animation
 * further down the page: Manim is the passive first watch, the step
 * animation afterwards is for stepping through the code.
 */
export default function ManimEmbed({ slug }: { slug: string }) {
  const video = getManimByProblemSlug(slug);
  if (!video) return null;

  return (
    <section id="manim-video" aria-label={`Manim animation: ${video.title}`} className="mb-14 scroll-mt-24">
      <h2 className="mb-2 text-[22px] font-semibold tracking-tight text-ink">
        Watch first: the intuition
      </h2>
      <hr className="mb-6 border-hairline" />
      <p className="mb-5 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
        A short Manim animation for the feeling behind this problem, before the
        steps.{' '}
        <Link
          href="/manim"
          className="font-medium text-primary no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          See all Manim animations
        </Link>
      </p>
      <div className="docs-card overflow-hidden bg-black p-0">
        <video
          controls
          playsInline
          preload="none"
          poster={video.posterUrl}
          src={video.videoUrl}
          title={`${video.title} — Manim animation`}
          className="block aspect-video w-full"
        />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted-48">{video.description}</p>
    </section>
  );
}
