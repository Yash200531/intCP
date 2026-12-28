import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { getAllProblems } from '@/lib/problems';
import { MANIM_ANIMATIONS } from '@/lib/manim';
import ProblemsPilot from '@/components/problem1/ProblemsPilot';
import '../test1/arclight.css';
import './problem1.css';

export const metadata: Metadata = {
  title: 'intCP problem1 — problems pilot in the /test1 theme',
  description:
    'A pilot rebuild of the intCP problems listing in the /test1 theme: same rounded boxes, pill controls and glow field, with the live search, URL-persisted filters and walkthrough links.',
  robots: { index: false, follow: false },
};

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist-a1',
  display: 'swap',
});

export default function Problem1PilotPage() {
  const all = getAllProblems();
  const patternCount = new Set(all.flatMap((p) => p.tags)).size;

  return (
        <div className={geist.variable}>
      <ProblemsPilot
        totalProblems={all.length}
        patternCount={patternCount}
        manimCount={MANIM_ANIMATIONS.length}
      />
    </div>
  );
}
