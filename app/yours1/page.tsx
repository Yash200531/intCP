import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getAllProblems } from '@/lib/problems';
import { COLLECTIONS, getCollectionProblems } from '@/lib/collections';
import YoursPilot, { type PilotCollectionRow } from '@/components/yours1/YoursPilot';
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
 * Pilot twin of /yours: same server-side session gate (guests go to
 * /login?next=/yours1 and return here after signing in), same
 * /api/saved data — only the presentation differs. Live /yours is
 * untouched; nothing here is promoted without Yash's phone judgement.
 */
export default async function Yours1PilotPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect('/login?next=%2Fyours1');
  }

  const collections: PilotCollectionRow[] = COLLECTIONS.map((collection) => ({
    id: collection.id,
    name: collection.name,
    tags: collection.tags,
    count: getCollectionProblems(collection).length,
  })).filter((collection) => collection.count > 0);

  return (
    <div className={geist.variable}>
      <YoursPilot walkthroughTotal={getAllProblems().length} collections={collections} />
    </div>
  );
}
