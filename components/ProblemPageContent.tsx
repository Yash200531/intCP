'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import ScrollProgress from '@/components/ScrollProgress';
import CodeTabs from '@/components/CodeTabs';
import Annotation from '@/components/Annotation';
import TableOfContents from '@/components/TableOfContents';
import DynamicAnimation from '@/components/DynamicAnimation';
import ExternalResources from '@/components/ExternalResources';
import ManimEmbed from '@/components/ManimEmbed';
import LogicPlayground from '@/components/compiler/LogicPlayground';
import SaveProblemButton from '@/components/auth/SaveProblemButton';
import { getLogicTemplate } from '@/lib/logicMode';
import ProblemContentSections from '@/app/problems/[slug]/ProblemContentSections';
import ComplexityReveal from '@/components/ComplexityReveal';
import { getProblemComplexities, isComplexityRevealEnabled } from '@/lib/complexityReveal';
import type { ProblemData } from '@/lib/problems';

// Illustrative examples for the preview; no contributor identities or vote counts are shown.
const MENTAL_MODELS: Record<string, { id: string; analogy: string }[]> = {
  'target-pair-match': [
    { id: '1', analogy: "Think of the Hash Map like a coat check. As you look at each number, you ask the attendant 'Do you have the coat that completes my pair?' If not, you check your own coat in and keep walking." },
    { id: '2', analogy: "It's like finding a matching puzzle piece. Instead of comparing your piece to every other piece in the box (O(N²)), you put every piece on the table first, then just look for the exact shape you need." },
    { id: '3', analogy: "Imagine a party where everyone wears a name tag with the number they need to pair with. As each person enters, they scan the room for their match. If their match is already there, they pair up. Otherwise, they sit down and wait." },
  ],
  'symmetrical-integer-check': [
    { id: '1', analogy: "It's like reading a book from both covers toward the middle. If you meet in the center and every page matched, the book is a palindrome." },
    { id: '2', analogy: "Think of it as building a mirror image from one end. Once your mirror is as tall as the remaining original, compare them." },
  ],
  'linked-list-cycle': [
    { id: '1', analogy: "Think of it as a running track. If two runners go at different speeds on a straight road, the fast one finishes and never sees the slow one again. But on a looped track, the fast runner must eventually lap the slow one — the collision IS the proof of a cycle." },
    { id: '2', analogy: "Imagine writing your name in each room you visit. A hash set is a guest book; the tortoise-and-hare is a memory trick: send two friends, one walking twice as fast. If the rooms form a loop, they'll bump into each other. No guest book needed." },
  ],
  'bracket-balance': [
    { id: '1', analogy: "It's like a stack of plates at a buffet. Each open bracket puts a plate down; each close bracket must match the TOP plate's color to take it away. If someone asks for a plate when the stack is empty, or the colors don't match, the meal (string) is invalid." },
    { id: '2', analogy: "Think of Russian nesting dolls. Every doll you open (opener) must be closed (closer) in the exact reverse order you opened them. The stack is just your hand holding the currently-open dolls, innermost on top of your attention." },
  ],
  'stack-built-queue': [
    { id: '1', analogy: "Picture two drinking glasses. Pour water into the first (push), and it fills top-down. When you need water from the 'front', pour the whole glass into the second glass — the first drops you added end up on top there, ready to be poured out first. Two flips of order = original order." },
    { id: '2', analogy: "It's a lazy assistant. New paperwork goes in the IN tray immediately (O(1)). The OUT tray is only refilled — by dumping and reversing the IN tray — the moment it's empty. Most days the assistant barely moves; the big dump is paid for by all the easy ones." },
  ],
  'reverse-linked-list': [
    { id: '1', analogy: "Think of a treasure hunt where each clue points to the next. To walk it backward, keep the clue you CAME from in your left hand, the clue you're ON in your right, and always jot down where the next clue is before you erase the current arrow." },
    { id: '2', analogy: "Imagine flipping a row of dominoes' arrows one at a time, but the row is a chain you're holding. Grab the next link before you let go of the old direction, or the rest of the chain falls into the void — that's nextTemp's entire job." },
  ],
  'kth-largest-element': [
    { id: '1', analogy: "It's a VIP room with a bouncer at a velvet rope (the heap root). The room fits only k people. New arrivals compare themselves to the bouncer — the WEAKEST person inside. If you're stronger, the bouncer evicts himself and lets you in. At closing time, the bouncer is the kth strongest in the club." },
    { id: '2', analogy: "Keep a podium of height k. The shortest person on the podium is its front row. Anyone taller than that shortest one bumps them off. You never need to remember the whole crowd — just the podium." },
  ],
};



interface NavProblem {
  slug: string;
  title: string;
  number: number;
  tags: string[];
}

interface ProblemPageContentProps {
  /** Approved problem-page style (valid-palindrome trial rolled out to all pages, Dec 29). */
  styleTrial?: boolean;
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
  return (
    <div className="mt-6">
      <button
        type="button"
        disabled
        aria-disabled="true"
        className="w-full cursor-not-allowed rounded-md bg-primary px-4 py-2 text-sm font-medium text-white opacity-60"
      >
        Posting coming soon
      </button>
    </div>
  );
}

export default function ProblemPageContent({ styleTrial = true, problem, hasAnimation, tocItems, prevProblem, nextProblem, allProblems = [] }: ProblemPageContentProps) {
  const [activeTab, setActiveTab] = useState('walkthrough');
  const trialRef = useRef<HTMLDivElement>(null);

  // Smooth dark <-> white shift on walkthrough pages: watch the theme
  // class next-themes puts on <html> and briefly mark the trial root;
  // problemPageTrial.css crossfades colour properties only (300ms,
  // reduced-motion off), so Manim/code playback is untouched. The
  // initial theme is only recorded — no transition on page load.
  useEffect(() => {
    if (!styleTrial) return;
    const el = trialRef.current;
    if (!el) return;
    let dark = document.documentElement.classList.contains('dark');
    let timer: number | undefined;
    const observer = new MutationObserver(() => {
      const next = document.documentElement.classList.contains('dark');
      if (next === dark) return;
      dark = next;
      el.classList.add('pp1-theme-shifting');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => el.classList.remove('pp1-theme-shifting'), 340);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [styleTrial]);
  const models = MENTAL_MODELS[problem.slug] ?? [];

  return (
    <>
      <ScrollProgress observeLayout={problem.slug === 'target-pair-match'} />

      <div ref={trialRef} data-problem-trial={styleTrial ? problem.slug : undefined} className={`mx-auto grid w-full max-w-[1280px] grid-cols-1 items-start justify-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_200px] md:py-10 xl:grid-cols-[200px_minmax(0,760px)_200px] xl:gap-8${styleTrial ? ' pp1-root' : ''}`}>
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
        <article className={`mx-auto w-full min-w-0 max-w-[760px]${styleTrial ? ' pp1-article' : ''}`}>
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
              <span className="ml-auto">
                <SaveProblemButton slug={problem.slug} title={problem.title} />
              </span>
            </div>
            {(() => {
              const complexities = isComplexityRevealEnabled(problem.slug)
                ? getProblemComplexities(problem)
                : null;
              const titleBlock = (
                <>
                  <h1 className="text-[32px] font-semibold leading-[1.15] tracking-tight text-ink">{problem.title}</h1>
            {problem.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {problem.tags.map((tag) => (
                  <span key={tag} className="rounded-full border border-hairline bg-canvas-parchment px-3 py-1 text-xs text-ink-muted-80">{tag}</span>
                ))}
              </div>
            )}
                </>
              );
              // Rollout (26 Dec 2026): hovering / focusing / tapping the
              // title box reveals its Time/Space complexity inside the
              // same rectangle on every walkthrough (lib/complexityReveal.ts).
              // A walkthrough whose values cannot be read renders
              // titleBlock unchanged.
              return complexities ? (
                <ComplexityReveal
                  complexities={complexities}
                  focusable
                  ariaLabel={`Time complexity ${complexities.time}, space complexity ${complexities.space}`}
                  overlayClassName="bg-transparent"
                  className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {titleBlock}
                </ComplexityReveal>
              ) : (
                titleBlock
              );
            })()}
          </header>

          {/* Controlled Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className={`mb-10 inline-flex h-auto flex-wrap items-center gap-0.5 rounded-full border border-hairline bg-canvas-parchment p-1${styleTrial ? ' pp1-tabs' : ''}`}>
              <TabsTrigger value="walkthrough" className="rounded-full px-4 py-1.5 text-[13px] font-medium transition-all data-[state=active]:bg-surface-pearl data-[state=active]:text-ink data-[state=active]:shadow-sm data-[state=inactive]:text-ink-muted-48">
                Official Walkthrough
              </TabsTrigger>
              <TabsTrigger value="mental-models" className="rounded-full px-4 py-1.5 text-[13px] font-medium transition-all data-[state=active]:bg-surface-pearl data-[state=active]:text-ink data-[state=active]:shadow-sm data-[state=inactive]:text-ink-muted-48">
                Community Models — Preview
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
              <div className="mb-5 rounded-lg border border-hairline bg-canvas-parchment p-4">
                <p className="mb-1 text-sm font-semibold text-ink">Preview only</p>
                <p className="m-0 text-sm leading-relaxed text-ink-muted-48">
                  These illustrative examples show how this section could work; they are not community submissions. Posting and voting aren&apos;t live yet.
                </p>
              </div>
              <div className="flex flex-col gap-4">
                {models.length > 0 ? models.map((model) => (
                  <div key={model.id} className="docs-card p-5">
                    <span className="mb-3 block text-xs font-medium uppercase tracking-wide text-ink-muted-48">Illustrative example</span>
                    <p className="m-0 text-[15px] italic leading-relaxed text-ink-muted-80">
                      &ldquo;{model.analogy}&rdquo;
                    </p>
                  </div>
                )) : (
                  <div className="docs-card p-5 text-sm text-ink-muted-48">
                    No preview examples are available for this problem yet.
                  </div>
                )}
              </div>
              <ContributeCTA />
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
        </aside>
      </div>
    </>
  );
}
