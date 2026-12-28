import Link from 'next/link';
import { getManimByProblemSlug } from '@/lib/manim';
import ManimPlayer from '@/components/manim/ManimPlayer';

/**
 * The Manim intuition animation for a walkthrough, shown above the
 * written steps. It is drawn live in the browser by ManimPlayer (no
 * video file). It complements — never replaces — the step-by-step
 * interactive animation further down the page: Manim is the passive
 * first watch, the step animation afterwards is for stepping through
 * the code.
 */
export default function ManimEmbed({ slug }: { slug: string }) {
  const animation = getManimByProblemSlug(slug);
  if (!animation) return null;

  const isCyclic = slug === 'cyclic-shift-cipher';

  return (
    <>
    {!isCyclic && (
    <section id="manim-video" aria-label={`Manim animation: ${animation.title}`} className="mb-14 scroll-mt-24">
      <h2 className="mb-2 text-[22px] font-semibold tracking-tight text-ink">
        Watch first: the intuition
      </h2>
      <hr className="mb-6 border-hairline" />
      <p className="mb-5 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
        A short Manim animation for the feeling behind this problem, rendered
        live in your browser — no video file is downloaded. Watch it here
        first, before the steps.{' '}
        <Link
          href="/manim"
          className="font-medium text-primary no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          See all Manim animations
        </Link>
      </p>
      <div className="docs-card overflow-hidden bg-black p-0">
        <ManimPlayer
          slug={animation.problemSlug}
          title={animation.title}
          durationSeconds={animation.durationSeconds}
        />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted-48">{animation.description}</p>
    </section>
    )}

    {slug === 'cyclic-shift-cipher' && (
      <section
        id="manim-video"
        aria-label="Manim animation: Cyclic Shift Cipher, blended cut"
        className="mb-14 scroll-mt-24"
      >
        <h2 className="mb-2 text-[22px] font-semibold tracking-tight text-ink">
          Watch first: the intuition
        </h2>
        <hr className="mb-6 border-hairline" />
        <p className="mb-5 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          This is the blended cut: smooth border-drawn boxes, gentle highlights
          and dimming finished letters, with a slower one-step-at-a-time
          teaching pace and pauses between steps.
          Silent, and still rendered live in your browser — no video file.
        </p>
        <div className="docs-card overflow-hidden bg-black p-0">
          <ManimPlayer
            slug="cyclic-shift-cipher-blend"
            title="Cyclic Shift Cipher — blended cut"
            durationSeconds={18}
          />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted-48">
          One read per shot with pauses between steps: t first, then the wrap
          to d, a and r — and the yellow answer reveals slowly at the end.
        </p>
      </section>
    )}
    </>
  );
}
