import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getAllProblems, type ProblemData } from '@/lib/problems';
import { COLLECTIONS, getCollectionProblems } from '@/lib/collections';
import YoursPilot, {
  type PilotCollectionRow,
  type PilotProblemRow,
} from '@/components/yours1/YoursPilot';
import '../test1/arclight.css';
import './yours1.css';

export const metadata: Metadata = {
  title: 'Yours pilot — intCP /yours1',
  description:
    'A pilot redraw of the signed-in Yours area in the three-pane workspace layout: saved problems as channels, the selected walkthrough as a thread, and problem details pinned on the right.',
  robots: { index: false, follow: false },
};

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist-a1',
  display: 'swap',
});

/**
 * Alias twin of live /yours: same server-side session gate (guests go
 * to /login?next=/yours1 and return here after signing in), same
 * /api/saved data, same component. The pilot UI was promoted to
 * /yours on 29 Dec 2026; this route keeps working as the same page.
 */
export default async function Yours1PilotPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect('/login?next=%2Fyours1');
  }

  const toProblemRow = (problem: ProblemData): PilotProblemRow => ({
    slug: problem.slug,
    title: problem.title,
    number: problem.number,
    difficulty: problem.difficulty,
    tags: problem.tags,
  });

  const collections: PilotCollectionRow[] = COLLECTIONS.map((collection) => {
    const problems = getCollectionProblems(collection).map(toProblemRow);
    return {
      id: collection.id,
      name: collection.name,
      tags: collection.tags,
      count: problems.length,
      problems,
    };
  }).filter((collection) => collection.count > 0);

  const walkthroughs: PilotProblemRow[] = getAllProblems()
    .map(toProblemRow)
    .sort((a, b) => a.number - b.number);

  return (
    <div className={geist.variable}>
      <YoursPilot
        walkthroughTotal={walkthroughs.length}
        collections={collections}
        walkthroughs={walkthroughs}
        syncScope={session.user.id}
      />
    </div>
  );
}
