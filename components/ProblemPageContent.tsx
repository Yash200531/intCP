'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import ScrollProgress from '@/components/ScrollProgress';
import CodeTabs from '@/components/CodeTabs';
import Annotation from '@/components/Annotation';
import TableOfContents from '@/components/TableOfContents';
import DynamicAnimation from '@/components/DynamicAnimation';
import ExternalResources from '@/components/ExternalResources';
import ManimEmbed from '@/components/ManimEmbed';
import LogicPlayground from '@/components/compiler/LogicPlayground';
import { getLogicTemplate } from '@/lib/logicMode';
import ProblemContentSections from '@/app/problems/[slug]/ProblemContentSections';
import { useToast } from '@/components/ToastProvider';
import type { ProblemData } from '@/lib/problems';

// Mental models data (same as ProblemTabs had)
const MENTAL_MODELS: Record<string, { id: string; author: string; initials: string; analogy: string; upvotes: number }[]> = {
  'target-pair-match': [
    { id: '1', author: 'David W.', initials: 'DW', analogy: "Think of the Hash Map like a coat check. As you look at each number, you ask the attendant 'Do you have the coat that completes my pair?' If not, you check your own coat in and keep walking.", upvotes: 42 },
    { id: '2', author: 'Elena G.', initials: 'EG', analogy: "It's like finding a matching puzzle piece. Instead of comparing your piece to every other piece in the box (O(N²)), you put every piece on the table first, then just look for the exact shape you need.", upvotes: 37 },
    { id: '3', author: 'Raj P.', initials: 'RP', analogy: "Imagine a party where everyone wears a name tag with the number they need to pair with. As each person enters, they scan the room for their match. If their match is already there, they pair up. Otherwise, they sit down and wait.", upvotes: 28 },
  ],
  'symmetrical-integer-check': [
    { id: '1', author: 'Lisa M.', initials: 'LM', analogy: "It's like reading a book from both covers toward the middle. If you meet in the center and every page matched, the book is a palindrome.", upvotes: 19 },
    { id: '2', author: 'Tom K.', initials: 'TK', analogy: "Think of it as building a mirror image from one end. Once your mirror is as tall as the remaining original, compare them.", upvotes: 15 },
  ],
  'linked-list-cycle': [
    { id: '1', author: 'Maya R.', initials: 'MR', analogy: "Think of it as a running track. If two runners go at different speeds on a straight road, the fast one finishes and never sees the slow one again. But on a looped track, the fast runner must eventually lap the slow one — the collision IS the proof of a cycle.", upvotes: 31 },
    { id: '2', author: 'Owen T.', initials: 'OT', analogy: "Imagine writing your name in each room you visit. A hash set is a guest book; the tortoise-and-hare is a memory trick: send two friends, one walking twice as fast. If the rooms form a loop, they'll bump into each other. No guest book needed.", upvotes: 24 },
  ],
  'bracket-balance': [
    { id: '1', author: 'Priya S.', initials: 'PS', analogy: "It's like a stack of plates at a buffet. Each open bracket puts a plate down; each close bracket must match the TOP plate's color to take it away. If someone asks for a plate when the stack is empty, or the colors don't match, the meal (string) is invalid.", upvotes: 45 },
    { id: '2', author: 'Ken A.', initials: 'KA', analogy: "Think of Russian nesting dolls. Every doll you open (opener) must be closed (closer) in the exact reverse order you opened them. The stack is just your hand holding the currently-open dolls, innermost on top of your attention.", upvotes: 29 },
  ],
  'stack-built-queue': [
    { id: '1', author: 'Rosa V.', initials: 'RV', analogy: "Picture two drinking glasses. Pour water into the first (push), and it fills top-down. When you need water from the 'front', pour the whole glass into the second glass — the first drops you added end up on top there, ready to be poured out first. Two flips of order = original order.", upvotes: 38 },
    { id: '2', author: 'Dev M.', initials: 'DM', analogy: "It's a lazy assistant. New paperwork goes in the IN tray immediately (O(1)). The OUT tray is only refilled — by dumping and reversing the IN tray — the moment it's empty. Most days the assistant barely moves; the big dump is paid for by all the easy ones.", upvotes: 26 },
  ],
  'reverse-linked-list': [
    { id: '1', author: 'Sofia L.', initials: 'SL', analogy: "Think of a treasure hunt where each clue points to the next. To walk it backward, keep the clue you CAME from in your left hand, the clue you're ON in your right, and always jot down where the next clue is before you erase the current arrow.", upvotes: 47 },
    { id: '2', author: 'Ahmed K.', initials: 'AK', analogy: "Imagine flipping a row of dominoes' arrows one at a time, but the row is a chain you're holding. Grab the next link before you let go of the old direction, or the rest of the chain falls into the void — that's nextTemp's entire job.", upvotes: 33 },
  ],
  'kth-largest-element': [
    { id: '1', author: 'Grace H.', initials: 'GH', analogy: "It's a VIP room with a bouncer at a velvet rope (the heap root). The room fits only k people. New arrivals compare themselves to the bouncer — the WEAKEST person inside. If you're stronger, the bouncer evicts himself and lets you in. At closing time, the bouncer is the kth strongest in the club.", upvotes: 52 },
    { id: '2', author: 'Liam C.', initials: 'LC', analogy: "Keep a podium of height k. The shortest person on the podium is its front row. Anyone taller than that shortest one bumps them off. You never need to remember the whole crowd — just the podium.", upvotes: 40 },
  ],
};

const DEFAULT_MODELS = [
  { id: 'default-1', author: 'Community', initials: '🧠', analogy: 'No community models yet. Be the first to share your mental model!', upvotes: 0 },
];

interface NavProblem {
  slug: string;
  title: string;
  number: number;
  tags: string[];
}

interface ProblemPageContentProps {
  problem: ProblemData;
  hasAnimation: boolean;
  tocItems: { id: string; title: string }[];
  prevProblem?: NavProblem;
  nextProblem?: NavProblem;
  allProblems?: NavProblem[];
}

function getDifficultyStyles(difficulty: 'Easy' | 'Medium' | 'Hard') {
  switch (difficulty) {
    case 'Easy': return 'bg-green-100 border-green-200 text-green-800';
    case 'Medium': return 'bg-yellow-100 border-yellow-200 text-yellow-800';
    case 'Hard': return 'bg-red-100 border-red-200 text-red-800';
  }
}

function ContributeCTA() {
  const { showToast } = useToast();

  return (
    <Card className="border-hairline bg-[rgba(194, 65, 12, 0.04)]">
      <CardContent className="p-5">
        <h3 className="text-sm font-semibold text-ink mb-1">
          Have an &ldquo;Aha!&rdquo; moment?
        </h3>
        <p className="text-xs text-ink-muted-48 leading-relaxed mb-4">
          Help other engineers by sharing the analogy or mental model that helped you crack this pattern.
        </p>
        <button
          onClick={() => showToast('Coming soon — community submissions are being built!', 'info')}
          className="w-full px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary-focus transition-colors"
        >
          Share Your Insight
        </button>
      </CardContent>
    </Card>
  );
}

export default function ProblemPageContent({ problem, hasAnimation, tocItems, prevProblem, nextProblem, allProblems = [] }: ProblemPageContentProps) {
  const [activeTab, setActiveTab] = useState('walkthrough');
  const models = MENTAL_MODELS[problem.slug] || DEFAULT_MODELS;

  return (
    <>
      <ScrollProgress />

      <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 items-start justify-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_200px] md:py-10 xl:grid-cols-[200px_minmax(0,760px)_200px] xl:gap-8">
        {/* Left rail — walkthrough index (xl screens, docs-style) */}
        <aside className="sticky top-[72px] hidden max-h-[calc(100vh-88px)] w-[200px] overflow-y-auto xl:block" aria-label="Walkthrough index">
          <nav aria-label="All walkthroughs">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
              Walkthroughs
            </h2>
            <ul className="m-0 list-none space-y-0.5 border-l border-hairline p-0">
              {allProblems.map((item) => {
                const isCurrent = item.slug === problem.slug;
                return (
                  <li key={item.slug}>
                    <Link
                      href={`/problems/${item.slug}`}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`block border-l-2 py-1.5 pl-3 pr-2 text-[13px] leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                        isCurrent
                          ? 'border-primary bg-canvas-parchment font-medium text-ink'
                          : 'border-transparent text-ink-muted-80 hover:border-primary/40 hover:text-ink'
                      }`}
                    >
                      <span className="mr-1.5 font-mono text-[11px] text-ink-muted-48">#{item.number}</span>
                      {item.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          {problem.tags.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
                Patterns here
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {problem.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/problems?pattern=${encodeURIComponent(tag)}`}
                    className="rounded-full border border-hairline bg-canvas-parchment px-2.5 py-1 text-xs text-ink-muted-80 no-underline transition-colors hover:border-primary/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Main content — readable docs column (~760px) */}
        <article className="mx-auto w-full min-w-0 max-w-[760px]">
          {/* Breadcrumb */}
          <nav className="mb-6 flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-ink-muted-80" aria-label="breadcrumb">
            <Link href="/" className="rounded transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">Home</Link>
            <span className="material-symbols-outlined text-base text-ink-muted-48" aria-hidden="true">chevron_right</span>
            <Link href="/problems" className="rounded transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">Problems</Link>
            <span className="material-symbols-outlined text-base text-ink-muted-48" aria-hidden="true">chevron_right</span>
            <span aria-current="page" className="min-w-0 truncate font-medium text-ink">{problem.title}</span>
          </nav>

          {/* Header */}
          <header className="mb-10">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getDifficultyStyles(problem.difficulty)}`}>
                {problem.difficulty}
              </span>
              <span className="inline-flex items-center rounded-full border border-hairline bg-canvas-parchment px-2.5 py-0.5 font-mono text-xs font-medium text-ink-muted-80">
                #{problem.number}
              </span>
            </div>
            <h1 className="text-[32px] font-semibold leading-[1.15] tracking-tight text-ink">{problem.title}</h1>
            {problem.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {problem.tags.map((tag) => (
                  <span key={tag} className="rounded-full border border-hairline bg-canvas-parchment px-3 py-1 text-xs text-ink-muted-80">{tag}</span>
                ))}
              </div>
            )}
          </header>

          {/* Controlled Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="mb-10 inline-flex h-auto flex-wrap items-center gap-0.5 rounded-full border border-hairline bg-canvas-parchment p-1">
              <TabsTrigger value="walkthrough" className="rounded-full px-4 py-1.5 text-[13px] font-medium transition-all data-[state=active]:bg-surface-pearl data-[state=active]:text-ink data-[state=active]:shadow-sm data-[state=inactive]:text-ink-muted-48">
                Official Walkthrough
              </TabsTrigger>
              <TabsTrigger value="mental-models" className="rounded-full px-4 py-1.5 text-[13px] font-medium transition-all data-[state=active]:bg-surface-pearl data-[state=active]:text-ink data-[state=active]:shadow-sm data-[state=inactive]:text-ink-muted-48">
                Community Models
              </TabsTrigger>
            </TabsList>

            {/* Official Walkthrough */}
            <TabsContent value="walkthrough" className="mt-0">
              <ManimEmbed slug={problem.slug} />

              <ProblemContentSections sections={problem.sections} />

              <section id="code" className="mb-14 scroll-mt-24">
                <h2 className="mb-2 text-[22px] font-semibold tracking-tight text-ink">Code Solutions</h2>
                <hr className="mb-6 border-hairline" />
                <CodeTabs solutions={problem.solutions} />
                {problem.annotationTarget && (
                  <div className="mt-6">
                    <Annotation
                      explanation={problem.annotationTarget.explanation}
                      targetStart={problem.annotationTarget.start}
                      targetEnd={problem.annotationTarget.end}
                    />
                  </div>
                )}
              </section>

              {(() => {
                const logicTemplate = getLogicTemplate(problem.slug);
                return logicTemplate ? (
                  <section id="try-logic" className="mb-14 scroll-mt-24">
                    <h2 className="mb-2 text-[22px] font-semibold tracking-tight text-ink">Try Your Logic</h2>
                    <hr className="mb-6 border-hairline" />
                    <LogicPlayground
                      template={logicTemplate}
                      solutionCode={problem.solutions.find((s) => s.language === 'java')?.code}
                    />
                  </section>
                ) : null;
              })()}

              {hasAnimation && (
                <section id="visualization" className="mb-14 scroll-mt-24">
                  <h2 className="mb-2 text-[22px] font-semibold tracking-tight text-ink">Visualization</h2>
                  <hr className="mb-6 border-hairline" />
                  <div className="docs-card overflow-hidden bg-canvas-parchment/60 p-4 sm:p-6">
                    <DynamicAnimation problemSlug={problem.slug} />
                  </div>
                </section>
              )}

              <ExternalResources slug={problem.slug} />
            </TabsContent>

            {/* Community Models */}
            <TabsContent value="mental-models" className="mt-0">
              <p className="mb-5 text-sm leading-relaxed text-ink-muted-48">
                Community-contributed analogies and mental models for understanding this problem.
              </p>
              <div className="flex flex-col gap-4">
                {models.map((model) => (
                  <div key={model.id} className="docs-card p-5">
                    <div className="mb-3 flex items-center gap-3">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="text-[11px] font-medium">{model.initials}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium text-ink">{model.author}</span>
                    </div>
                    <p className="m-0 text-[15px] italic leading-relaxed text-ink-muted-80">
                      &ldquo;{model.analogy}&rdquo;
                    </p>
                    <div className="mt-3 flex items-center gap-1">
                      <button type="button" aria-label={`Upvote ${model.author}'s model`} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-muted-48 transition-colors hover:bg-canvas-parchment hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m18 15-6-6-6 6" /></svg>
                        <span>{model.upvotes}</span>
                      </button>
                      <button type="button" aria-label="Downvote this model" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-muted-48 transition-colors hover:bg-canvas-parchment hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>

          {/* LeetCode link */}
          <div className="mb-10 mt-4">
            <a href={problem.leetcodeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-primary transition-colors hover:text-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
              <span className="material-symbols-outlined text-base" aria-hidden="true">open_in_new</span>
              View original problem on LeetCode
            </a>
          </div>

          {/* Prev / next footer navigation (docs-style) */}
          {(prevProblem || nextProblem) && (
            <nav aria-label="More walkthroughs" className="mb-4 grid gap-4 border-t border-hairline pt-8 sm:grid-cols-2">
              {prevProblem ? (
                <Link href={`/problems/${prevProblem.slug}`} className="docs-card docs-card-link group block p-5 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                  <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-muted-48">&larr; Previous</span>
                  <span className="block text-[15px] font-semibold leading-snug text-ink group-hover:text-primary">{prevProblem.title}</span>
                  <span className="mt-1 block font-mono text-xs text-ink-muted-48">#{prevProblem.number}</span>
                </Link>
              ) : <span aria-hidden="true" />}
              {nextProblem && (
                <Link href={`/problems/${nextProblem.slug}`} className="docs-card docs-card-link group block p-5 text-right no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                  <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-muted-48">Next &rarr;</span>
                  <span className="block text-[15px] font-semibold leading-snug text-ink group-hover:text-primary">{nextProblem.title}</span>
                  <span className="mt-1 block font-mono text-xs text-ink-muted-48">#{nextProblem.number}</span>
                </Link>
              )}
            </nav>
          )}
        </article>

        {/* Right rail — "On this page" on xl, leaderboard from lg up */}
        <aside className="sticky top-[72px] hidden w-[200px] shrink-0 space-y-8 self-start lg:block" aria-label="Page sidebar">
          {activeTab === 'walkthrough' && (
            <div className="hidden xl:block">
              <TableOfContents items={tocItems} />
            </div>
          )}
          {activeTab === 'mental-models' && <ContributeCTA />}
        </aside>
      </div>
    </>
  );
}
