import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { getAllProblems } from '@/lib/problems';
import {
  COLLECTIONS,
  getAllPatternsWithCounts,
  getCollectionProblems,
  difficultySummary,
} from '@/lib/collections';
import CollectionsPilot, {
  type PilotCollection,
} from '@/components/collection1/CollectionsPilot';
import '../test1/arclight.css';
import './collection1.css';

export const metadata: Metadata = {
  title: 'intCP collection1 — Collections pilot in the /test1 theme',
  description:
    'A pilot rebuild of the intCP Collections page in the /test1 theme: same pattern collections, counts and walkthrough links, in rounded boxes with pill controls.',
  robots: { index: false, follow: false },
};

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist-a1',
  display: 'swap',
});

export default function Collection1PilotPage() {
  const allProblems = getAllProblems();
  const patterns = getAllPatternsWithCounts();
  const collections: PilotCollection[] = COLLECTIONS.map((collection) => {
    const problems = getCollectionProblems(collection);
    return {
      id: collection.id,
      name: collection.name,
      description: collection.description,
      summary: difficultySummary(problems),
      problems: problems.map((problem) => ({
        slug: problem.slug,
        number: problem.number,
        title: problem.title,
        difficulty: problem.difficulty,
        tags: problem.tags,
      })),
    };
  }).filter((collection) => collection.problems.length > 0);

  return (
    <div className={geist.variable}>
      <CollectionsPilot
        collections={collections}
        patterns={patterns}
        walkthroughTotal={allProblems.length}
      />
    </div>
  );
}
