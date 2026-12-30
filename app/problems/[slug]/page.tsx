import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { getProblemBySlug, getAllProblems } from '@/lib/problems';
import { hasAnimationComponent } from '@/lib/animationMap';
import { getManimByProblemSlug } from '@/lib/manim';
import ProblemPageContent from '@/components/ProblemPageContent';
import ProblemPillHeader from '@/components/pilots/ProblemPillHeader';
import '@/components/problemPageTrial.css';
import '@/app/test1/arclight.css';

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist-a1',
  display: 'swap',
});

// Generate static params for all 9 problem pages (SSG)
export async function generateStaticParams() {
  const problems = getAllProblems();
  return problems.map((problem) => ({
    slug: problem.slug,
  }));
}

// Dynamic metadata generation based on the problem
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const problem = getProblemBySlug(slug);

  if (!problem) {
    return { title: 'Problem Not Found — intCP' };
  }

  return {
    title: `${problem.title} — intCP`,
    description: problem.description,
  };
}

export default async function ProblemDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = getProblemBySlug(slug);

  if (!problem) {
    notFound();
  }

  const hasAnimation = hasAnimationComponent(slug);

  // Build TOC items from problem sections + code section
  const tocItems = [
    ...(getManimByProblemSlug(slug) ? [{ id: 'manim-video', title: 'Watch: Manim Intuition' }] : []),
    ...problem.sections.map((section) => ({
      id: section.id,
      title: section.title,
    })),
    { id: 'code', title: 'Code Solutions' },
    ...(hasAnimation ? [{ id: 'visualization', title: 'Visualization' }] : []),
    { id: 'further-reading', title: 'Further Reading' },
  ];

  const allProblems = getAllProblems();
  const currentIndex = allProblems.findIndex((p) => p.slug === slug);
  const navProblem = (p: (typeof allProblems)[number] | undefined) =>
    p ? { slug: p.slug, title: p.title, number: p.number, tags: p.tags } : undefined;

  return (
    <div className={`${geist.variable} intcp-problem-pill-page`}>
      <ProblemPillHeader />
    <ProblemPageContent
      problem={problem}
      hasAnimation={hasAnimation}
      tocItems={tocItems}
      prevProblem={navProblem(allProblems[currentIndex - 1])}
      nextProblem={navProblem(allProblems[currentIndex + 1])}
      allProblems={allProblems.map((p) => ({
        slug: p.slug,
        title: p.title,
        number: p.number,
        tags: p.tags,
      }))}
    />
    </div>
  );
}
