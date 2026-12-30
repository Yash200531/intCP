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
import '../yours1/yours1.css';

export const metadata: Metadata = {
  title: 'Yours — intCP',
  description: 'Your saved walkthroughs and the playground, signed in to your intCP account.',
  robots: { index: false, follow: false },
};

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist-a1',
  display: 'swap',
});

/**
 * Live /yours: the warm three-pane workspace UI promoted from the
 * /yours1 pilot (Yash judged it perfect on 29 Dec 2026), now with the
 * shared black pill header and Holo Mosaic peach backdrop like the
 * other default pages. Same server-side session gate (guests go to
 * /login?next=/yours and return here after signing in) and same
 * /api/saved data as before. /yours1 redirects here.
 */
export default async function YoursPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect('/login?next=%2Fyours');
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
        withPillNav
      />
    </div>
  );
}
