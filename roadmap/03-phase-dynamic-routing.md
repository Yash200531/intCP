# Phase 3: Dynamic Routing & Mock Data

> **Goal:** Implement the `[slug]` routing pattern and the Client Component Islands to make the UI reactive. Still no auth or database — all data comes from a local TypeScript file.

---

## Step 1: The Source of Truth

### 1.1 — Create `lib/problems.ts`

This file is the single source of truth for ALL problem data. Define the TypeScript interfaces first:

```typescript
export interface ProblemSection {
  id: string;        // Used for URL hash links and TOC
  title: string;     // Section heading
  content: string;   // HTML content (rendered via dangerouslySetInnerHTML)
}

export interface CodeSolution {
  language: 'java' | 'cpp';
  code: string;
}

export interface ProblemData {
  slug: string;
  title: string;
  number: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  tags: string[];
  description: string;
  leetcodeUrl: string;
  solutions: CodeSolution[];
  sections: ProblemSection[];
  annotationTarget?: {
    start: string;
    end: string;
    explanation: string;
  };
}
```

### 1.2 — Populate with Our Proprietary Names

Create the `problems` Record using our custom curriculum names:

```typescript
export const problems: Record<string, ProblemData> = {
  'target-pair-match': {
    slug: 'target-pair-match',
    title: 'Target Pair Match',
    number: 1,
    difficulty: 'Easy',
    tags: ['Array', 'Hash Table'],
    description: 'Given an array and a target, find two numbers that add up to the target.',
    leetcodeUrl: 'https://leetcode.com/problems/two-sum/',
    solutions: [
      { language: 'java', code: `class Solution { ... }` },
      { language: 'cpp', code: `class Solution { ... }` },
    ],
    sections: [
      { id: 'problem', title: 'Problem Statement', content: '<p>...</p>' },
      { id: 'intuition', title: 'Intuition', content: '<p>...</p>' },
      { id: 'approach', title: 'Approach: One-Pass Hash Map', content: '<p>...</p>' },
      { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: '<p>...</p>' },
      { id: 'complexity', title: 'Complexity', content: '<p>...</p>' },
      { id: 'learnings', title: 'Key Learnings', content: '<ul>...</ul>' },
    ],
  },
  'binary-signal-streak': { /* ... */ },
  'symmetrical-integer-check': { /* ... */ },
  'valid-palindrome': { /* ... */ },
  'reverse-string': { /* ... */ },
  'maximum-average-subarray-i': { /* ... */ },
  'minimal-threshold-window': { /* ... */ },
  'maximum-number-of-vowels-in-a-substring-of-given-length': { /* ... */ },
  'distinct-character-span': { /* ... */ },
};
```

**Start with 2-3 fully populated problems. Add the rest incrementally.**

### 1.3 — Add Helper Functions

```typescript
export function getProblemBySlug(slug: string): ProblemData | undefined {
  return problems[slug];
}

export function getAllProblems(): ProblemData[] {
  return Object.values(problems);
}

export function filterProblems(query: string, difficulty?: string): ProblemData[] {
  let results = getAllProblems();
  if (query) {
    const lower = query.toLowerCase();
    results = results.filter(p => p.title.toLowerCase().includes(lower));
  }
  if (difficulty) {
    results = results.filter(p => p.difficulty === difficulty);
  }
  return results;
}
```

**Verify:** Import `getAllProblems()` in `app/problems/page.tsx` and replace the hardcoded mock data with real data from this file.

---

## Step 2: The Dynamic Route

### 2.1 — Create `app/problems/[slug]/page.tsx` (Server Component)

```tsx
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getProblemBySlug, getAllProblems } from '@/lib/problems';
import ProblemPageContent from '@/components/ProblemPageContent';

// Pre-build all problem pages at deploy time (SSG)
export async function generateStaticParams() {
  const problems = getAllProblems();
  return problems.map((p) => ({ slug: p.slug }));
}

// Dynamic page title for SEO
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const problem = getProblemBySlug(slug);
  if (!problem) return { title: 'Not Found — intCP' };
  return { title: `${problem.title} — intCP`, description: problem.description };
}

// The page itself
export default async function ProblemPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const problem = getProblemBySlug(slug);

  if (!problem) {
    notFound();  // Shows 404 page
  }

  // Build TOC items from sections
  const tocItems = problem.sections.map((s) => ({ id: s.id, title: s.title }));

  return <ProblemPageContent problem={problem} tocItems={tocItems} />;
}
```

**Key concepts:**
- `generateStaticParams` → Next.js pre-builds HTML for every slug at deploy time
- `generateMetadata` → dynamic page titles for browser tabs + Google
- `await params` → Next.js 15+ pattern for accessing route parameters
- `notFound()` → renders the 404 page if slug doesn't match

### 2.2 — Verify Routing

- Visit `/problems/target-pair-match` → should render (even if ugly for now)
- Visit `/problems/nonexistent-slug` → should show 404
- Visit `/problems` → the list should now link to real slugs

---

## Step 3: Client Islands & Interactivity

### 3.1 — Create `components/ProblemPageContent.tsx` (Client Component)

This is the main interactive container for the problem detail page. It needs `'use client'` because it manages tab state and sidebar context.

```tsx
'use client';

import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import type { ProblemData } from '@/lib/problems';

interface Props {
  problem: ProblemData;
  tocItems: { id: string; title: string }[];
}

export default function ProblemPageContent({ problem, tocItems }: Props) {
  const [activeTab, setActiveTab] = useState('walkthrough');

  return (
    <div className="mx-auto w-full max-w-7xl px-4 md:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
      {/* LEFT COLUMN: Main Content (8/12) */}
      <article className="lg:col-span-8 min-w-0">
        {/* Breadcrumb */}
        {/* Problem Header (title, difficulty, tags) */}
        
        {/* Tabbed Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="walkthrough">Official Walkthrough</TabsTrigger>
            <TabsTrigger value="mental-models">Community Models</TabsTrigger>
          </TabsList>

          <TabsContent value="walkthrough">
            {/* ProblemContentSections (renders section HTML) */}
            {/* CodeTabs (Java/C++ switcher) */}
          </TabsContent>

          <TabsContent value="mental-models">
            {/* Community analogies (mock data) */}
          </TabsContent>
        </Tabs>
      </article>

      {/* RIGHT COLUMN: Sticky Sidebar (4/12) */}
      <aside className="hidden lg:block lg:col-span-4 space-y-6 sticky top-[68px] self-start">
        {/* Context-aware: swap based on activeTab */}
        {activeTab === 'walkthrough' && <TableOfContents items={tocItems} />}
        {activeTab === 'mental-models' && <ContributeCTA />}
      </aside>
    </div>
  );
}
```

### 3.2 — Build Supporting Client Components

#### `components/CodeTabs.tsx`
- `'use client'` — needs state for active tab + copy button
- Props: `solutions: CodeSolution[]`
- Tab buttons for each language
- Copy-to-clipboard with `navigator.clipboard.writeText()`
- Code rendered in `<pre><code>` with `font-fragment`
- Syntax highlighting via CSS token classes

#### `components/TableOfContents.tsx`
- `'use client'` — needs IntersectionObserver for scroll spy
- Props: `items: { id: string; title: string }[]`
- Highlights active section in purple
- Click to smooth-scroll

#### `components/ScrollProgress.tsx`
- `'use client'` — needs scroll event listener
- Fixed bar at top showing scroll percentage
- Purple gradient fill

#### `app/problems/[slug]/ProblemContentSections.tsx`
- `'use client'` — needs IntersectionObserver for scroll-reveal
- Props: `sections: ProblemSection[]`
- Renders HTML content via `dangerouslySetInnerHTML`
- Each section fades in as it enters viewport

### 3.3 — The Context-Aware Sidebar Pattern

The key innovation: **the sidebar changes based on which tab is active.**

```tsx
// When viewing "Official Walkthrough":
// → Sidebar shows Table of Contents (scroll spy)

// When viewing "Community Models":
// → Sidebar shows "Contribute" CTA card
```

Build the `ContributeCTA` as a simple card:
```tsx
function ContributeCTA() {
  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardContent className="p-5">
        <h3 className="text-sm font-semibold">Have an "Aha!" moment?</h3>
        <p className="text-xs text-ink-muted-48 mt-1">
          Share the analogy that helped you crack this pattern.
        </p>
        <Button className="w-full mt-4">Share Your Insight</Button>
      </CardContent>
    </Card>
  );
}
```

---

## Step 4: Wire Up the Problems List

### 4.1 — Update `app/problems/page.tsx`

Replace the hardcoded mock data with imports from `lib/problems.ts`:

```tsx
import { getAllProblems, filterProblems } from '@/lib/problems';
```

The search + filter logic stays the same (local `useState`), but now operates on real data.

### 4.2 — Make Cards Link to Dynamic Routes

```tsx
<Link href={`/problems/${problem.slug}`}>
  <Card>...</Card>
</Link>
```

Clicking a problem card should now navigate to the full detail page.

---

## Step 5: The Animation System (Optional for Phase 3)

If you want visualizations now:

### 5.1 — Create `lib/animationMap.ts`

```typescript
export const animationMap: Record<string, () => Promise<{ default: any }>> = {
  'target-pair-match': () => import('@/components/animations/TwoSumAnimation'),
  // Add more as you build them
};

export function hasAnimationComponent(slug: string): boolean {
  return slug in animationMap;
}
```

### 5.2 — Create `components/DynamicAnimation.tsx`

```tsx
'use client';
import dynamic from 'next/dynamic';
import { animationMap } from '@/lib/animationMap';

export default function DynamicAnimation({ problemSlug }: { problemSlug: string }) {
  const loader = animationMap[problemSlug];
  if (!loader) return null;
  const Component = dynamic(loader, { ssr: false });
  return <Component problemSlug={problemSlug} />;
}
```

### 5.3 — Build ONE Animation Component

Create `components/animations/TwoSumAnimation.tsx` using GSAP:
- Play / Reset / Speed controls
- Visualizes the algorithm step-by-step
- Uses `.gsap-animation-container` CSS class

**Build one. Test it. Then duplicate the pattern.**

---

## Checkpoint ✓

Before moving to Phase 4 (Auth & Database), verify ALL of the following:

- [ ] `lib/problems.ts` contains at least 3 fully populated problems
- [ ] `/problems` page loads data from `lib/problems.ts` (not hardcoded)
- [ ] Search and difficulty filter still work correctly
- [ ] Clicking a problem card navigates to `/problems/[slug]`
- [ ] `/problems/target-pair-match` renders the full problem detail
- [ ] `/problems/nonexistent` shows a 404 page
- [ ] Two-column grid layout: content left, sidebar right
- [ ] Table of Contents highlights active section while scrolling
- [ ] Code tabs switch between Java and C++
- [ ] Copy button copies code to clipboard
- [ ] Tab switching works: "Official Walkthrough" ↔ "Community Models"
- [ ] Sidebar swaps: TOC on walkthrough, Contribute CTA on community
- [ ] Content sections fade in as you scroll (scroll-reveal)
- [ ] Scroll progress bar shows reading progress
- [ ] No TypeScript errors
- [ ] Works in both light and dark themes

**Only proceed to Phase 4 when every box is checked.**
