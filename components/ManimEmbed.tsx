import Link from 'next/link';
import { getManimByProblemSlug } from '@/lib/manim';
import ManimPlayer from '@/components/manim/ManimPlayer';

/**
 * Spoken lines for the second Cyclic teaching cut only, from the
 * lispking/video-skills teaching script shape (short spoken sentences:
 * intro, one line per core step, one-line summary) timed to that
 * scene's shots. ManimPlayer speaks them with browser speechSynthesis
 * synced to play/pause/seek -- no audio file is saved or downloaded.
 * The first (manim_skill) embed above stays silent.
 */
const CYCLIC_TEACHER_NARRATION = [
  { start: 0.8, text: 'Read every letter three places ahead.' },
  { start: 3.2, text: 'Position zero reads three ahead, to t.' },
  { start: 5.8, text: 'Position one jumps past the end, wraps to d.' },
  { start: 8.4, text: 'Next, position two reads a.' },
  { start: 11.0, text: 'Then position three reads r.' },
  { start: 13.4, text: 'Answer is tdar. Wrap around with modulo.' },
];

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
          to follow. Spoken narration follows each shot (speaker button to
          mute). Also rendered live in your browser, no video or audio file.
        </p>
        <div className="docs-card overflow-hidden bg-black p-0">
          <ManimPlayer
            slug="cyclic-shift-cipher-teacher"
            title="Cyclic Shift Cipher — step-by-step teaching cut"
            durationSeconds={16.2}
            narration={CYCLIC_TEACHER_NARRATION}
          />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted-48">
          Read k ahead from the original, one letter per shot: t first, then the
          wrap to d, a and r — answer tdar.
        </p>
      </section>
    )}

    {slug === 'cyclic-shift-cipher' && (
      <section
        id="manim-video-blend"
        aria-label="Manim animation: Cyclic Shift Cipher, blended cut"
        className="mb-14 scroll-mt-24"
      >
        <h2 className="mb-2 text-[22px] font-semibold tracking-tight text-ink">
          Watch once more: the blended cut
        </h2>
        <hr className="mb-6 border-hairline" />
        <p className="mb-5 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          A third cut that blends both styles: the smooth border-drawn boxes,
          gentle highlights and dimming finished letters from the first cut,
          with the slower one-step-at-a-time teaching pace of the second.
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
