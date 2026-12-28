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

  return (
    <>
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

    {slug === 'cyclic-shift-cipher' && (
      <section
        id="manim-video-teacher"
        aria-label="Manim animation: Cyclic Shift Cipher, step-by-step teaching cut"
        className="mb-14 scroll-mt-24"
      >
        <h2 className="mb-2 text-[22px] font-semibold tracking-tight text-ink">
          Watch again: one step at a time
        </h2>
        <hr className="mb-6 border-hairline" />
        <p className="mb-5 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          The same problem in a slower teaching cut — a short intro, then one
          read per shot with pauses between steps, so each wrap-around is easy
          to follow. Also rendered live in your browser, no video file.
        </p>
        <div className="docs-card overflow-hidden bg-black p-0">
          <ManimPlayer
            slug="cyclic-shift-cipher-teacher"
            title="Cyclic Shift Cipher — step-by-step teaching cut"
            durationSeconds={16.2}
          />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted-48">
          Read k ahead from the original, one letter per shot: t first, then the
          wrap to d, a and r — answer tdar.
        </p>
      </section>
    )}
    </>
  );
}
