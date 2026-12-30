import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { getProblemBySlug } from '@/lib/problems';
import {
  MANIM_TOPICS,
  MANIM_ANIMATIONS,
  formatManimDuration,
  getManimByTopic,
} from '@/lib/manim';
import ManimPilot, {
  type PilotManimTopic,
} from '@/components/manim1/ManimPilot';
import '../test1/arclight.css';
import '../manim1/manim1.css';

export const metadata: Metadata = {
  title: 'Manim Visuals — intCP',
  description:
    'Short Manim animations for the intuition behind classic coding problems — water between bars, linked-list cycles, tree heights, hash-map pair matching and bracket stacks — drawn live in your browser, each linked to its full walkthrough.',
};

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist-a1',
  display: 'swap',
});

export default function ManimPage() {
  const topics: PilotManimTopic[] = MANIM_TOPICS.map((topic) => ({
    id: topic.id,
    name: topic.name,
    description: topic.description,
    animations: getManimByTopic(topic.id).map((animation) => {
      const problem = getProblemBySlug(animation.problemSlug);
      return {
        id: animation.id,
        slug: animation.problemSlug,
        title: animation.title,
        description: animation.description,
        durationSeconds: animation.durationSeconds,
        durationLabel: formatManimDuration(animation.durationSeconds),
        sourceFile: animation.sourceFile,
        problemNumber: problem?.number ?? null,
        difficulty: problem?.difficulty ?? null,
      };
    }),
  })).filter((topic) => topic.animations.length > 0);

  return (
    <div className={geist.variable}>
      <ManimPilot
        topics={topics}
        sceneCount={MANIM_ANIMATIONS.length}
        linkedCount={new Set(MANIM_ANIMATIONS.map((a) => a.problemSlug)).size}
      />
    </div>
  );
}
