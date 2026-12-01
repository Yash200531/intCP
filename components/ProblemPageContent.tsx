'use client';

import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import ScrollProgress from '@/components/ScrollProgress';
import SaveToggle from '@/components/SaveToggle';
import CodeTabs from '@/components/CodeTabs';
import Annotation from '@/components/Annotation';
import TableOfContents from '@/components/TableOfContents';
import DynamicAnimation from '@/components/DynamicAnimation';
import SpacedRepTracker from '@/components/SpacedRepTracker';
import OptimizationLeaderboard from '@/components/OptimizationLeaderboard';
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

interface ProblemPageContentProps {
  problem: ProblemData;
  hasAnimation: boolean;
  tocItems: { id: string; title: string }[];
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

export default function ProblemPageContent({ problem, hasAnimation, tocItems }: ProblemPageContentProps) {
  const [activeTab, setActiveTab] = useState('walkthrough');
  const models = MENTAL_MODELS[problem.slug] || DEFAULT_MODELS;

  return (
    <>
      <ScrollProgress />

      <div className="mx-auto w-full max-w-7xl px-4 md:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Main content — Left column */}
        <article className="lg:col-span-8 min-w-0">
          {/* Breadcrumb */}
          <nav className="mb-6 flex items-center gap-2 text-sm text-ink-muted-80" aria-label="breadcrumb">
            <a href="/" className="transition-colors hover:text-primary">Home</a>
            <span className="material-symbols-outlined text-base" aria-hidden="true">chevron_right</span>
            <a href="/problems" className="transition-colors hover:text-primary">Problems</a>
            <span className="material-symbols-outlined text-base" aria-hidden="true">chevron_right</span>
            <span className="text-ink">{problem.title}</span>
          </nav>

          {/* Header */}
          <header className="mb-10">
            <div className="mb-4 flex items-center gap-4">
              <span className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium ${getDifficultyStyles(problem.difficulty)}`}>
                {problem.difficulty}
              </span>
              <span className="inline-flex items-center rounded-md border border-hairline bg-canvas-parchment px-2.5 py-0.5 text-xs font-medium text-ink-muted-80">
                #{problem.number}
              </span>
              <SaveToggle problemSlug={problem.slug} />
            </div>
            <h1 className="text-3xl font-semibold text-ink tracking-tight">{problem.title}</h1>
            {problem.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {problem.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-canvas-parchment px-3 py-1 text-xs text-ink-muted-80">{tag}</span>
                ))}
              </div>
            )}
          </header>

          {/* Controlled Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="mb-8 inline-flex h-9 items-center rounded-md bg-[#f2ead9] p-1 gap-0.5">
              <TabsTrigger value="walkthrough" className="rounded-sm px-4 py-1.5 text-xs font-medium transition-all data-[state=active]:bg-surface-pearl data-[state=active]:text-ink data-[state=active]:shadow-sm data-[state=inactive]:text-ink-muted-48">
                Official Walkthrough
              </TabsTrigger>
              <TabsTrigger value="mental-models" className="rounded-sm px-4 py-1.5 text-xs font-medium transition-all data-[state=active]:bg-surface-pearl data-[state=active]:text-ink data-[state=active]:shadow-sm data-[state=inactive]:text-ink-muted-48">
                Community Models
              </TabsTrigger>
            </TabsList>

            {/* Official Walkthrough */}
            <TabsContent value="walkthrough" className="mt-0">
              <ProblemContentSections sections={problem.sections} />

              <section id="code" className="scroll-mt-24 mb-12">
                <h2 className="mb-2 text-2xl font-semibold text-ink">Code Solutions</h2>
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

              {hasAnimation && (
                <section id="visualization" className="scroll-mt-24 mb-12">
                  <h2 className="mb-2 text-2xl font-semibold text-ink">Visualization</h2>
                  <hr className="mb-6 border-hairline" />
                  <div className="rounded-lg border border-hairline bg-canvas-parchment p-6">
                    <DynamicAnimation problemSlug={problem.slug} />
                  </div>
                </section>
              )}
            </TabsContent>

            {/* Community Models */}
            <TabsContent value="mental-models" className="mt-0">
              <p className="text-sm text-ink-muted-48 mb-4">
                Community-contributed analogies and mental models for understanding this problem.
              </p>
              <div className="flex flex-col gap-4">
                {models.map((model) => (
                  <div key={model.id} className="border border-hairline rounded-lg p-5 bg-surface-pearl shadow-sm">
                    <div className="flex items-center gap-3 mb-3">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="text-[11px] font-medium">{model.initials}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium text-ink">{model.author}</span>
                    </div>
                    <p className="text-[15px] text-ink-muted-80 leading-relaxed italic">
                      &ldquo;{model.analogy}&rdquo;
                    </p>
                    <div className="mt-3 flex items-center gap-1">
                      <button type="button" className="inline-flex items-center gap-1 text-ink-muted-48 hover:text-ink hover:bg-canvas-parchment rounded-md px-2 py-1 text-xs transition-colors">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m18 15-6-6-6 6" /></svg>
                        <span>{model.upvotes}</span>
                      </button>
                      <button type="button" className="inline-flex items-center gap-1 text-ink-muted-48 hover:text-ink hover:bg-canvas-parchment rounded-md px-2 py-1 text-xs transition-colors">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" /></svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>

          {/* LeetCode link */}
          <div className="mt-8 mb-12">
            <a href={problem.leetcodeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-primary transition-colors hover:text-primary-focus">
              <span className="material-symbols-outlined text-base">open_in_new</span>
              View original problem on LeetCode
            </a>
          </div>
        </article>

        {/* Sticky sidebar — Right column (context-aware) */}
        <aside className="hidden lg:block lg:col-span-4 space-y-6 sticky top-[68px] self-start max-h-[calc(100vh-80px)] overflow-y-auto">
          {/* Context-aware: TOC only on walkthrough */}
          {activeTab === 'walkthrough' && <TableOfContents items={tocItems} />}

          {/* Context-aware: Contribute CTA only on community models */}
          {activeTab === 'mental-models' && <ContributeCTA />}

          {/* Always visible */}
          <SpacedRepTracker problemSlug={problem.slug} />
          <OptimizationLeaderboard />
        </aside>
      </div>
    </>
  );
}
