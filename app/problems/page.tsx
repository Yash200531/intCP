import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { getAllProblems } from '@/lib/problems';
import { MANIM_ANIMATIONS } from '@/lib/manim';
import ProblemsPilot from '@/components/problem1/ProblemsPilot';
import '../test1/arclight.css';
import '../problem1/problem1.css';

export const metadata: Metadata = {
  title: 'Problems — intCP',
  description:
    'Every intCP walkthrough in one calm place: search by title, number, pattern or tag, filter by difficulty, and open thought-process-first walkthroughs with Java and C++ solutions.',
};

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist-a1',
  display: 'swap',
});

export default function ProblemsPage() {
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
