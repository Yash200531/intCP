import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { getAllProblems } from '@/lib/problems';
import { MANIM_ANIMATIONS } from '@/lib/manim';
import ProblemsPilot from '@/components/problems1/ProblemsPilot';
import '../test1/arclight.css';
import '../yours1/yours1.css';
import './problems1.css';

export const metadata: Metadata = {
  title: 'intCP problems1 — Problems pilot in the /yours theme',
  description:
    'A pilot rebuild of the intCP problems listing inside the warm /yours workspace theme: same search, URL-persisted filters, counts and walkthrough links as the live page.',
  robots: { index: false, follow: false },
};

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist-a1',
  display: 'swap',
});

export default function Problems1PilotPage() {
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
