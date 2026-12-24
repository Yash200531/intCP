import Link from 'next/link';
import type { Metadata } from 'next';
import HeroBadge from '@/components/HeroBadge';
import HomeField from '@/components/home/HomeField';
import ClickSpark from '@/components/reactbits/ClickSpark';
import CountUp from '@/components/reactbits/CountUp';
import FadeContent from '@/components/reactbits/FadeContent';
import { getAllProblems } from '@/lib/problems';
import { animationMap } from '@/lib/animationMap';

export const metadata: Metadata = {
  title: 'intCP — Understanding Algorithmic Thought Processes',
  description:
    'An open source community for understanding how people solve problems. Explore thought processes, multiple approaches, and interactive visualizations.',
};

export const revalidate = 3600;

const LEETCODE_USERNAME = 'yash3100';
// Verified snapshot (20 Dec 2026), used only if the live LeetCode fetch is
// unavailable at build/revalidation time.
const LEETCODE_SOLVED_FALLBACK = 266;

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

export default async function HomePage() {
  const leetcodeSolved = await getLeetCodeSolvedCount();
  const allProblems = getAllProblems();
  const walkthroughCount = allProblems.length;
  const visualizationCount = Object.keys(animationMap).length;
  const tagCount = new Set(allProblems.flatMap((problem) => problem.tags)).size;

  return (
    <div>
      {/* Hero Section — White canvas */}
      <section className="hero-mesh relative isolate overflow-hidden py-section text-center">
        <HomeField />
        <div className="relative z-10 max-w-container mx-auto px-6">
          {/* Hero headline: intCP [Rotating Badge] */}
          <div className="mb-4">
            <HeroBadge />
          </div>

          <p className="text-sm text-ink-muted-48 mt-5 mb-4 tracking-tight">
            Learn how people think &middot; Explore multiple approaches &middot; Grow together
          </p>

          <p className="text-[17px] text-ink-muted-80 max-w-2xl mx-auto mb-8 leading-[1.47]">
            An open source community for understanding how people solve problems.
            Each walkthrough explores <strong className="text-ink font-semibold">thought processes</strong>,
            alternative approaches, and the reasoning behind every decision. Built for
            everyone who wants to understand the <em>how</em> and <em>why</em> of algorithmic thinking.
          </p>

          <div className="flex items-center justify-center gap-4 flex-wrap">
            <ClickSpark sparkColor="#ffffff"><Link
              href="/problems"
              className="inline-flex items-center gap-2 px-[22px] py-[11px] rounded-pill bg-primary text-white font-normal text-[17px] transition-transform hover:scale-[0.97] active:scale-95 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
            >
              Explore thought processes
            </Link></ClickSpark>
            <Link
              href="/lets-talk"
              className="inline-flex items-center gap-2 px-[22px] py-[11px] rounded-pill border border-primary text-primary font-normal text-[17px] transition-transform hover:scale-[0.97] active:scale-95 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
            >
              Community &amp; vision
            </Link>
            <Link
              href="/problems#problems-search"
              className="inline-flex items-center gap-2 rounded-pill px-[22px] py-[11px] text-[17px] font-normal text-ink-muted-80 no-underline transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
              Search problems
            </Link>
          </div>
        </div>
      </section>

      {/* Stats — Parchment section */}
      <section className="bg-canvas-parchment py-xxl">
        <div className="max-w-container mx-auto px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48 mb-4">
            By the numbers
          </p>
          <FadeContent><div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
            <StatCard label="LeetCode Problems Solved" value={leetcodeSolved} href="https://leetcode.com/u/yash3100/" />
            <StatCard label="Walkthroughs Built" value={walkthroughCount} />
            <StatCard label="Topics & Patterns" value={tagCount} />
            <StatCard label="Interactive Visualizations" value={visualizationCount} />
          </div></FadeContent>
          <p className="text-xs text-ink-muted-48 mt-4">
            LeetCode count for{' '}
            <a
              href="https://leetcode.com/u/yash3100/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-primary"
            >
              @yash3100
            </a>{' '}
            refreshes hourly; walkthrough, visualization, and tag counts sync automatically from the problem data on this site.
          </p>
        </div>
      </section>

      {/* What Makes intCP Different — White section */}
      <section className="bg-canvas py-section">
        <div className="max-w-container mx-auto px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48 mb-4">
            What makes intCP different
          </p>
          <FadeContent><div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FeatureCard
              icon="psychology"
              title="Thought Processes, Not Solutions"
              description="Every walkthrough explores how someone arrived at an approach. What observations led there? What dead ends appeared along the way?"
            />
            <FeatureCard
              icon="call_split"
              title="Multiple Approaches"
              description="No single approach tells the full story. Each problem explores brute force, improved, and optimal solutions with trade-offs."
            />
            <FeatureCard
              icon="visibility"
              title="Visual Understanding"
              description="Algorithms come to life through interactive animations. Watch pointers move, windows slide, and data transform."
            />
            <FeatureCard
              icon="group_add"
              title="Community Driven"
              description="intCP is open source and built for contributors. Share your own thought processes, alternative approaches, and beginner tips."
            />
          </div></FadeContent>
        </div>
      </section>

      {/* Explore Algorithmic Patterns — Parchment section */}
      <section className="bg-canvas-parchment py-section">
        <div className="max-w-container mx-auto px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48 mb-4">
            Explore algorithmic patterns
          </p>
          <p className="text-[17px] text-ink-muted-80 mb-6 leading-[1.47]" style={{ maxWidth: '540px' }}>
            Each pattern groups related problems. Understanding the pattern helps you recognize it in unfamiliar contexts.
          </p>
          <FadeContent><div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PatternCard
              href="/problems/maximum-average-subarray-i"
              label="// Sliding Window (Fixed)"
              name="Maximum Average Subarray I"
              desc="Running sum technique for k-length subarrays in O(N) time."
            />
            <PatternCard
              href="/problems/minimal-threshold-window"
              label="// Sliding Window (Variable)"
              name="Minimal Threshold Window"
              desc="Expand and contract the window to find the smallest valid subarray."
            />
            <PatternCard
              href="/problems/target-pair-match"
              label="// Hash Map"
              name="Target Pair Match"
              desc="Complement lookup in a single pass. The classic space-time tradeoff."
            />
            <PatternCard
              href="/problems/valid-palindrome"
              label="// Two Pointers"
              name="Valid Palindrome"
              desc="Converging pointers with character filtering. O(N) time, O(1) space."
            />
            <PatternCard
              href="/problems/reverse-linked-list"
              label="// Linked List"
              name="Reverse Linked List"
              desc="Flip every next pointer with three pointers. The classic in-place reversal."
            />
            <PatternCard
              href="/problems/linked-list-cycle"
              label="// Linked List"
              name="Linked List Cycle"
              desc="Floyd's tortoise and hare. Detect a cycle in O(N) time with O(1) memory."
            />
            <PatternCard
              href="/problems/bracket-balance"
              label="// Stack"
              name="Bracket Balance"
              desc="Push openers, pop on closers. Nesting is LIFO — the stack proves validity."
            />
            <PatternCard
              href="/problems/stack-built-queue"
              label="// Queue · Stack"
              name="Stack-Built Queue"
              desc="Two reversals cancel. Build a FIFO queue from LIFO stacks, amortised O(1)."
            />
            <PatternCard
              href="/problems/kth-largest-element"
              label="// Heap"
              name="Kth Largest Element"
              desc="A min-heap of size k tracks the elite. The root is the kth largest."
            />
          </div></FadeContent>
        </div>
      </section>

      {/* CTA — White */}
      <section className="bg-canvas py-xxl text-center">
        <div className="max-w-container mx-auto px-6">
          <ClickSpark sparkColor="#ffffff"><Link
            href="/problems"
            className="inline-flex items-center gap-2 px-[22px] py-[11px] rounded-pill bg-primary text-white font-normal text-[17px] transition-transform hover:scale-[0.97] active:scale-95 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
          >
            View all walkthroughs
          </Link></ClickSpark>
        </div>
      </section>
    </div>
  );
}

/* ── Helper Components (Server Components, no interactivity) ── */

function StatCard({ label, value, href }: { label: string; value: number; href?: string }) {
  return (
    <div className="docs-card p-lg text-center">
      <span className="block text-xs text-ink-muted-48 mb-1">{label}</span>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${label}: ${value} on LeetCode`}
          className="block text-2xl font-semibold text-ink hover:text-primary transition-colors no-underline"
        >
          <CountUp to={value} duration={1.4} />
        </a>
      ) : (
        <span className="block text-2xl font-semibold text-ink"><CountUp to={value} duration={1.4} /></span>
      )}
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <div className="docs-card p-lg">
      <span className="material-symbols-outlined text-2xl text-primary mb-3 block">{icon}</span>
      <h3 className="text-[17px] font-semibold text-ink mb-2">{title}</h3>
      <p className="text-sm text-ink-muted-80 leading-relaxed m-0">{description}</p>
    </div>
  );
}

function PatternCard({ href, label, name, desc }: { href: string; label: string; name: string; desc: string }) {
  return (
    <Link
      href={href}
      className="docs-card docs-card-link group block rounded-xl p-lg no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      <span className="mb-1 flex items-center justify-between gap-3">
        <span className="block font-mono text-xs text-ink-muted-48">{label}</span>
        <span aria-hidden="true" className="text-ink-muted-48 transition-all group-hover:translate-x-0.5 group-hover:text-primary">&rarr;</span>
      </span>
      <span className="mb-1 block text-[17px] font-semibold text-ink group-hover:text-primary">
        {name}
      </span>
      <span className="block text-sm leading-relaxed text-ink-muted-80">{desc}</span>
    </Link>
  );
}
