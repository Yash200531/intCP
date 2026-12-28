import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { getAllProblems, getProblemBySlug, type ProblemData } from '@/lib/problems';
import { COLLECTIONS, getCollectionProblems } from '@/lib/collections';
import { MANIM_ANIMATIONS, getManimByProblemSlug } from '@/lib/manim';
import ArclightPilot from '@/components/test1/ArclightPilot';
import type { PilotCollection, PilotProblem, SearchProblem } from '@/components/test1/pilotData';
import './arclight.css';

export const metadata: Metadata = {
  title: 'intCP test1 — an Arclight-style homepage pilot',
  description:
    'A pilot redesign of the intCP homepage in the Arclight layout: one workspace for walkthroughs, Manim scenes and pattern collections.',
  robots: { index: false, follow: false },
};

export const revalidate = 3600;

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist-a1',
  display: 'swap',
});

const LEETCODE_USERNAME = 'yash3100';
const LEETCODE_SOLVED_FALLBACK = 296;

async function getLeetCodeSolvedCount(): Promise<number> {
  try {
    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: `https://leetcode.com/u/${LEETCODE_USERNAME}/`,
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
      },
      body: JSON.stringify({
        query:
          'query solvedCount($username: String!) { matchedUser(username: $username) { submitStatsGlobal { acSubmissionNum { difficulty count } } } }',
        variables: { username: LEETCODE_USERNAME },
      }),
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return LEETCODE_SOLVED_FALLBACK;
    const data = await response.json();
    const all = data?.data?.matchedUser?.submitStatsGlobal?.acSubmissionNum?.find(
      (entry: { difficulty: string; count: number }) => entry.difficulty === 'All',
    )?.count;
    return typeof all === 'number' && Number.isFinite(all) && all > 0 ? all : LEETCODE_SOLVED_FALLBACK;
  } catch {
    return LEETCODE_SOLVED_FALLBACK;
  }
}

function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, ' ').replace(/\\s+/g, ' ').trim();
}

function sectionText(problem: ProblemData, ids: string[], fallback = ''): string {
  const section =
    problem.sections.find((s) => ids.includes(s.id)) ??
    problem.sections.find((s) => ids.some((id) => s.id.startsWith(id)));
  return section ? stripHtml(section.content) : fallback;
}

const PICK_SLUGS: { slug: string; label: string }[] = [
  { slug: 'target-pair-match', label: 'target-pair' },
  { slug: 'distinct-character-span', label: 'sliding-window' },
  { slug: 'linked-list-cycle', label: 'linked-list' },
  { slug: 'tree-height-measure', label: 'tree-height' },
];

export default async function Test1PilotPage() {
  const all = getAllProblems();
  const bySlug = new Map(all.map((p) => [p.slug, p]));

  const collectionData: PilotCollection[] = COLLECTIONS.map((collection) => {
    const problems = getCollectionProblems(collection);
    return {
      id: collection.id,
      name: collection.name,
      description: collection.description,
      count: problems.length,
      firstSlug: problems[0]?.slug ?? null,
    };
  }).filter((c) => c.count > 0);

  const picks: PilotProblem[] = PICK_SLUGS.flatMap(({ slug, label }) => {
    const problem = getProblemBySlug(slug) ?? bySlug.get(slug);
    if (!problem) return [];
    const pattern =
      collectionData.find((c) => {
        const source = COLLECTIONS.find((x) => x.id === c.id);
        return source?.tags.some((t) => problem.tags.includes(t));
      }) ?? null;
    const approach = problem.sections.find((s) => s.id.startsWith('approach'));
    return [
      {
        slug: problem.slug,
        label,
        title: problem.title,
        number: problem.number,
        difficulty: problem.difficulty,
        statement: stripHtml(problem.description).slice(0, 280),
        intuition: sectionText(problem, ['intuition'], stripHtml(problem.description)).slice(0, 260),
        approachTitle: approach?.title ?? 'Approach',
        approachText: sectionText(problem, ['approach'], '').slice(0, 240),
        patternName: pattern?.name ?? problem.tags[0] ?? 'Patterns',
        patternDesc:
          pattern?.description ??
          'Filed under its pattern, so the next problem of this kind feels familiar.',
        tags: problem.tags,
        manimSeconds: getManimByProblemSlug(problem.slug)?.durationSeconds ?? null,
      },
    ];
  });

  const searchIndex: SearchProblem[] = [...all]
    .sort((a, b) => a.number - b.number)
    .map((p) => ({
      slug: p.slug,
      title: p.title,
      number: p.number,
      difficulty: p.difficulty,
      tags: p.tags,
    }));

  const [solvedCount] = await Promise.all([getLeetCodeSolvedCount()]);

  return (
    <div className={geist.variable}>
      <ArclightPilot
        picks={picks}
        collections={collectionData}
        searchIndex={searchIndex}
        walkthroughCount={all.length}
        animationCount={MANIM_ANIMATIONS.length}
        solvedCount={solvedCount}
        featuredManimTitle={
          getManimByProblemSlug('target-pair-match')?.title ??
          MANIM_ANIMATIONS[0]?.title ??
          'Target Pair Match'
        }
      />
    </div>
  );
}
