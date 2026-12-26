import Link from 'next/link';
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import HeroBadge from '@/components/HeroBadge';
import JourneyScrub from '@/components/home/JourneyScrub';
import MeltingWord from '@/components/home/MeltingWord';
import HomeSearch from '@/components/home/HomeSearch';
import journey from '@/components/home/HomeJourney.module.css';
import ClickSpark from '@/components/reactbits/ClickSpark';
import CountUp from '@/components/reactbits/CountUp';
import FadeContent from '@/components/reactbits/FadeContent';
import { getAllProblems } from '@/lib/problems';
import { animationMap } from '@/lib/animationMap';
import { MANIM_ANIMATIONS } from '@/lib/manim';

export const metadata: Metadata = {
  title: 'intCP — Understanding Algorithmic Thought Processes',
  description:
    'An open source community for understanding how people solve problems. Explore thought processes, multiple approaches, and interactive visualizations.',
};

export const revalidate = 3600;

const LEETCODE_USERNAME = 'yash3100';
// Verified snapshot (20 Dec 2026), used only if the live LeetCode fetch is
// unavailable at build/revalidation time.
const LEETCODE_SOLVED_FALLBACK = 278;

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

const FEATURES = [
  {
    icon: 'psychology',
    title: 'Thought Processes, Not Solutions',
    description:
      'Every walkthrough explores how someone arrived at an approach. What observations led there? What dead ends appeared along the way?',
  },
  {
    icon: 'call_split',
    title: 'Multiple Approaches',
    description:
      'No single approach tells the full story. Each problem explores brute force, improved, and optimal solutions with trade-offs.',
  },
  {
    icon: 'visibility',
    title: 'Visual Understanding',
    description:
      'Algorithms come to life through interactive animations. Watch pointers move, windows slide, and data transform.',
  },
  {
    icon: 'group_add',
    title: 'Community Driven',
    description:
      'intCP is open source and built for contributors. Share your own thought processes, alternative approaches, and beginner tips.',
  },
] as const;

const PATTERNS = [
  { href: '/problems/maximum-average-subarray-i', label: '// Sliding Window (Fixed)', name: 'Maximum Average Subarray I', desc: 'Running sum technique for k-length subarrays in O(N) time.' },
  { href: '/problems/minimal-threshold-window', label: '// Sliding Window (Variable)', name: 'Minimal Threshold Window', desc: 'Expand and contract the window to find the smallest valid subarray.' },
  { href: '/problems/target-pair-match', label: '// Hash Map', name: 'Target Pair Match', desc: 'Complement lookup in a single pass. The classic space-time tradeoff.' },
  { href: '/problems/valid-palindrome', label: '// Two Pointers', name: 'Valid Palindrome', desc: 'Converging pointers with character filtering. O(N) time, O(1) space.' },
  { href: '/problems/reverse-linked-list', label: '// Linked List', name: 'Reverse Linked List', desc: 'Flip every next pointer with three pointers. The classic in-place reversal.' },
  { href: '/problems/linked-list-cycle', label: '// Linked List', name: 'Linked List Cycle', desc: "Floyd's tortoise and hare. Detect a cycle in O(N) time with O(1) memory." },
  { href: '/problems/bracket-balance', label: '// Stack', name: 'Bracket Balance', desc: 'Push openers, pop on closers. Nesting is LIFO — the stack proves validity.' },
  { href: '/problems/stack-built-queue', label: '// Queue · Stack', name: 'Stack-Built Queue', desc: 'Two reversals cancel. Build a FIFO queue from LIFO stacks, amortised O(1).' },
  { href: '/problems/kth-largest-element', label: '// Heap', name: 'Kth Largest Element', desc: 'A min-heap of size k tracks the elite. The root is the kth largest.' },
] as const;

export default async function HomePage() {
  const leetcodeSolved = await getLeetCodeSolvedCount();
  const allProblems = getAllProblems();
  const walkthroughCount = allProblems.length;
  const visualizationCount = Object.keys(animationMap).length;
  const tagCount = new Set(allProblems.flatMap((problem) => problem.tags)).size;
  const manimCount = MANIM_ANIMATIONS.length;
  const searchIndex = allProblems.map((problem) => ({
    slug: problem.slug,
    title: problem.title,
    number: problem.number,
    difficulty: problem.difficulty,
    tags: problem.tags.slice(0, 3),
  }));

  return (
    <div className={journey.journey} data-home-journey>
      <JourneyScrub />
      <div className={journey.progressRail} aria-hidden="true">
        <div className={journey.progressFill} />
      </div>

      <div className="relative z-10">
        {/* ── Beat 0 · The field opens ─────────────────────────────── */}
        <section className="relative overflow-hidden pt-20 pb-20 sm:pt-24 sm:pb-28 text-center">
          <span aria-hidden="true" className={journey.heroGlow} />
          <span aria-hidden="true" className={journey.heroGlowTeal} />
          <span aria-hidden="true" data-hero-watermark className={journey.heroSideMark}>
            CP
          </span>
          <span aria-hidden="true" className={`${journey.token} hidden lg:block left-[3%] top-[16%]`} style={{ '--plx': '-40px' } as CSSProperties}>two pointers</span>
          <span aria-hidden="true" className={`${journey.token} hidden lg:block right-[3%] top-[13%]`} style={{ '--plx': '-90px', animationDelay: '-2s' } as CSSProperties}>sliding window</span>
          <span aria-hidden="true" className={`${journey.token} hidden md:block left-[4%] bottom-[15%]`} style={{ '--plx': '-55px', animationDelay: '-4s' } as CSSProperties}>stack · LIFO</span>
          <span aria-hidden="true" className={`${journey.token} hidden lg:block right-[4%] bottom-[19%]`} style={{ '--plx': '-110px', animationDelay: '-1s' } as CSSProperties}>hash map</span>

          <div className="relative max-w-container mx-auto px-4 sm:px-6">
            <div className={journey.heroStage}>
            <FadeContent y={10}>
              <p className="mb-7 flex justify-center" data-hero-eyebrow>
                <span className={journey.eyebrowPill}>
                  <span aria-hidden="true" className={journey.eyebrowDot} />
                  {'// scroll the field · open-source walkthroughs'}
                </span>
              </p>
            </FadeContent>
            <div className="mb-2 relative">
              <HeroBadge />
            </div>
            <p className="text-sm sm:text-[15px] font-medium text-ink-muted-80 mt-6 mb-4 tracking-tight">
              Learn how people think{' '}
              <span aria-hidden="true" className="text-primary">&middot;</span> Explore multiple approaches{' '}
              <span aria-hidden="true" className="text-primary">&middot;</span> Grow together
            </p>
            <p className="text-[17px] sm:text-lg text-ink-muted-80 max-w-2xl mx-auto mb-10 leading-[1.47]">
              An open source community for understanding how people solve problems.
              Each walkthrough explores <strong className="text-ink font-semibold">thought processes</strong>,
              alternative approaches, and the reasoning behind every decision. Built for
              everyone who wants to understand the <em className="text-primary font-semibold">how</em> and <em className="text-primary font-semibold">why</em> of algorithmic thinking.
            </p>
            <div className="flex items-center justify-center gap-4 flex-wrap">
              <ClickSpark sparkColor="#ffffff"><Link
                href="/problems"
                className={`inline-flex items-center gap-2 px-[22px] py-[11px] rounded-pill ${journey.ctaPrimary} text-white font-normal text-[17px] transition-transform hover:scale-[0.97] active:scale-95 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2`}
              >
                Explore thought processes
              </Link></ClickSpark>
              <Link
                href="/lets-talk"
                className={`inline-flex items-center gap-2 px-[22px] py-[11px] rounded-pill border border-primary text-primary ${journey.btnSoft} font-normal text-[17px] transition-transform hover:scale-[0.97] active:scale-95 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2`}
              >
                Community &amp; vision
              </Link>
              <HomeSearch problems={searchIndex} shortcut />
            </div>
            <a
              href="#field-numbers"
              className="mt-10 inline-flex flex-col items-center gap-2 text-ink-muted-80 font-medium no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-lg px-3 py-1"
              aria-label="Scroll down to the numbers section"
            >
              <span className="font-mono text-[11px] tracking-[0.2em] uppercase">descend</span>
              <span aria-hidden="true" className="text-lg leading-none">&darr;</span>
            </a>
            </div>
          </div>
        </section>

        {/* ── Homepage melting-word pilot ─────────────────────────── */}
        <MeltingWord />

        {/* ── Beat 1 · By the numbers, in the field ────────────────── */}
        <section id="field-numbers" className="relative py-24 sm:py-32">
          <span
            aria-hidden="true"
            className={`${journey.ghostWord} right-[-2%] top-2 text-[26vw] sm:text-[11rem]`}
            style={{ '--plx': '-50px' } as CSSProperties}
          >
            Grow
          </span>
          <div className="relative max-w-container mx-auto px-6">
            <FadeContent>
              <p className={`font-mono text-xs font-medium tracking-[0.18em] uppercase text-ink-muted-80 ${journey.beatLabel}`}>
                {'01 // by the numbers'}
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-ink max-w-[36rem]">
                A field that keeps growing
              </h2>
            </FadeContent>
            <FadeContent delay={80}>
              <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
                <StatField label="LeetCode Problems Solved" value={leetcodeSolved} href="https://leetcode.com/u/yash3100/" />
                <StatField label="Walkthroughs Built" value={walkthroughCount} />
                <StatField label="Topics & Patterns" value={tagCount} />
                <StatField label="Interactive Visualizations" value={visualizationCount} />
              </div>
            </FadeContent>
            <p className="text-xs text-ink-muted-48 mt-10">
              LeetCode count for{' '}
              <a href="https://leetcode.com/u/yash3100/" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">
                @yash3100
              </a>{' '}
              refreshes hourly; walkthrough, visualization, and tag counts sync automatically from the problem data on this site.
            </p>
          </div>
        </section>

        {/* ── Beat 2 · What makes intCP different — strata ─────────── */}
        <section className="relative py-24 sm:py-32 overflow-hidden">
          <span
            aria-hidden="true"
            className={`${journey.ghostWord} left-[-3%] top-6 text-[26vw] sm:text-[11rem]`}
            style={{ '--plx': '-80px' } as CSSProperties}
          >
            Why
          </span>
          <div className="relative max-w-container mx-auto px-6">
            <FadeContent>
              <p className={`font-mono text-xs font-medium tracking-[0.18em] uppercase text-ink-muted-80 ${journey.beatLabel}`}>
                {'02 // what makes intCP different'}
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-ink max-w-[36rem]">
                Thought processes, not solutions
              </h2>
            </FadeContent>
            <div className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
              {FEATURES.map((feature, index) => (
                <FadeContent
                  key={feature.title}
                  delay={index * 70}
                  className="h-full"
                >
                  <FeatureIsland
                    index={index + 1}
                    icon={feature.icon}
                    title={feature.title}
                    description={feature.description}
                  />
                </FadeContent>
              ))}
            </div>
          </div>
        </section>

        {/* ── Beat 3 · Explore algorithmic patterns — constellation ── */}
        <section className="relative py-24 sm:py-32 overflow-hidden">
          <span
            aria-hidden="true"
            className={`${journey.ghostWord} right-[-4%] top-4 text-[24vw] sm:text-[10rem]`}
            style={{ '--plx': '-60px' } as CSSProperties}
          >
            Patterns
          </span>
          <div className="relative max-w-container mx-auto px-6">
            <FadeContent>
              <p className={`font-mono text-xs font-medium tracking-[0.18em] uppercase text-ink-muted-80 ${journey.beatLabel}`}>
                {'03 // explore algorithmic patterns'}
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-ink max-w-[36rem]">
                Recognize the pattern, anywhere
              </h2>
              <p className="text-[17px] text-ink-muted-80 mt-4 leading-[1.47]" style={{ maxWidth: '540px' }}>
                Each pattern groups related problems. Understanding the pattern helps you recognize it in unfamiliar contexts.
              </p>
            </FadeContent>
            <FadeContent delay={80}>
              <div className={`${journey.patternGrid} mt-12 grid grid-cols-1 sm:grid-cols-2 gap-4`}>
                {PATTERNS.map((pattern, index) => (
                  <PatternCard key={pattern.href} {...pattern} index={index + 1} />
                ))}
              </div>
            </FadeContent>
          </div>
        </section>

        {/* ── Beat 4 · Watch the intuition move (Manim) ────────────── */}
        <section className="relative py-24 sm:py-32 overflow-hidden">
          <span
            aria-hidden="true"
            className={`${journey.ghostWord} left-[-2%] bottom-2 text-[24vw] sm:text-[10rem]`}
            style={{ '--plx': '-90px' } as CSSProperties}
          >
            Watch
          </span>
          <div className={`relative max-w-container mx-auto ${journey.beatPanel}`}>
            <FadeContent>
              <p className={`font-mono text-xs font-medium tracking-[0.18em] uppercase text-ink-muted-80 ${journey.beatLabel}`}>
                {'04 // watch the intuition move'}
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-ink max-w-[36rem]">
                {manimCount} animations, drawn live in your browser
              </h2>
              <p className="text-[17px] text-ink-muted-80 mt-4 leading-[1.47] max-w-2xl">
                Short Manim scenes for the feeling behind a problem — before you read a
                single step. No video is downloaded from the server; every scene renders
                client-side and links to its full walkthrough.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/manim"
                  className={`inline-flex items-center gap-2 px-[22px] py-[11px] rounded-pill ${journey.ctaPrimary} text-white font-normal text-[17px] transition-transform hover:scale-[0.97] active:scale-95 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2`}
                >
                  Watch the Manim field
                </Link>
                <Link
                  href="/problems"
                  className={`inline-flex items-center gap-2 px-[22px] py-[11px] rounded-pill border border-primary text-primary ${journey.btnSoft} font-normal text-[17px] transition-transform hover:scale-[0.97] active:scale-95 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2`}
                >
                  Browse walkthroughs
                </Link>
              </div>
            </FadeContent>
          </div>
        </section>

        {/* ── Finale · Deep field ──────────────────────────────────── */}
        <section className="relative py-28 sm:py-40 text-center">{/* no overflow-hidden here: the finale search panel flips upward past this section's top edge and must not be clipped (root .journey already clips x) */}
          <span
            aria-hidden="true"
            className={`${journey.ghostWord} left-[-3%] top-8 text-[26vw] sm:text-[12rem]`}
            style={{ '--plx': '-70px' } as CSSProperties}
          >
            Go deeper
          </span>
          <span aria-hidden="true" className={`${journey.token} hidden md:block left-[3%] top-[20%]`} style={{ '--plx': '-60px' } as CSSProperties}>BFS · levels</span>
          <span aria-hidden="true" className={`${journey.token} hidden lg:block right-[3%] bottom-[20%]`} style={{ '--plx': '-100px', animationDelay: '-3s' } as CSSProperties}>DP · memoize</span>
          <div className={`relative max-w-container mx-auto ${journey.finalePanel}`}>
            <FadeContent>
              <p className={`font-mono text-xs font-medium tracking-[0.18em] uppercase text-white/60 ${journey.beatLabel}`}>
                {'05 // the field is deep'}
              </p>
              <h2 className="mt-4 text-4xl sm:text-5xl font-extrabold text-[#fffaf3]">
                Start with a thought process
              </h2>
              <p className="text-[17px] text-white/70 mt-4 mb-10 leading-[1.47] max-w-[36rem] mx-auto">
                {walkthroughCount} walkthroughs, each with its approach, dry run,
                Java and C++ solutions, and a pattern to carry into the next problem.
              </p>
              <div className="flex items-center justify-center gap-4 flex-wrap">
                <ClickSpark sparkColor="#ffffff"><Link
                  href="/problems"
                  className={`inline-flex items-center gap-2 px-[22px] py-[11px] rounded-pill ${journey.ctaPrimary} text-white font-normal text-[17px] transition-transform hover:scale-[0.97] active:scale-95 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2`}
                >
                  View all walkthroughs
                </Link></ClickSpark>
                <HomeSearch problems={searchIndex} tone="dark" />
              </div>
            </FadeContent>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ── Field helpers (Server Components) ── */

function StatField({ label, value, href }: { label: string; value: number; href?: string }) {
  const inner = (
    <>
      <span className="block font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-ink-muted-80 mb-3">
        {label}
      </span>
      <span className="block text-5xl sm:text-6xl font-extrabold tracking-tight text-ink">
        <CountUp to={value} duration={1.4} />
      </span>
      <span aria-hidden="true" className={`mt-5 block h-1.5 w-16 rounded-full ${journey.statBar}`} />
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label}: ${value} on LeetCode`} className="block no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-lg">
      {inner}
    </a>
  ) : (
    <div>{inner}</div>
  );
}

function FeatureIsland({ index, icon, title, description }: { index: number; icon: string; title: string; description: string }) {
  const num = String(index).padStart(2, '0');
  return (
    <article className={`docs-card relative flex h-full flex-col overflow-hidden p-6 sm:p-8 ${journey.featureCard}`} style={{ background: 'color-mix(in srgb, var(--surface-pearl) 88%, transparent)' }}>
      <span aria-hidden="true" className="pointer-events-none absolute right-5 top-4 text-5xl font-extrabold leading-none text-ink/[0.07] select-none">
        {num}
      </span>
      <span aria-hidden="true" className={`relative z-10 ${journey.iconChip}`}>
        <span className="material-symbols-outlined">{icon}</span>
      </span>
      <h3 className="relative z-10 text-xl font-semibold text-ink mb-2">{title}</h3>
      <p className="relative z-10 text-[15px] text-ink-muted-80 leading-relaxed m-0">{description}</p>
    </article>
  );
}

function PatternCard({ href, label, name, desc, index }: { href: string; label: string; name: string; desc: string; index: number }) {
  const num = String(index).padStart(2, '0');
  return (
    <Link
      href={href}
      className={`docs-card docs-card-link group flex h-full flex-col rounded-2xl p-6 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${journey.patternCard}`}
      style={{ background: 'color-mix(in srgb, var(--surface-pearl) 88%, transparent)' }}
    >
      <span className="mb-2 flex items-center justify-between gap-3">
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className={journey.numChip}>{num}</span>
          <span className="block font-mono text-xs text-ink-muted-48">{label}</span>
        </span>
        <span aria-hidden="true" className="text-ink-muted-48 transition-all group-hover:translate-x-0.5 group-hover:text-primary">&rarr;</span>
      </span>
      <span className="mb-1 block text-[17px] font-semibold text-ink group-hover:text-primary">
        {name}
      </span>
      <span className="block text-sm leading-relaxed text-ink-muted-80">{desc}</span>
    </Link>
  );
}
