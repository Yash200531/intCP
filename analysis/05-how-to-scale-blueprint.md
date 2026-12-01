# 05 — How to Scale: Blueprint

> Step-by-step guides for adding new problems, pages, providers, and deploying to production.

---

## Adding a 10th Problem (Complete Checklist)

Adding a new problem to intCP requires exactly **3 steps**. The dynamic routing system auto-discovers it — no route files to create!

---

### Step 1: Add Problem Metadata to `lib/problems.ts`

Open `lib/problems.ts` and add a new entry to the `problems` object.

**Copy this template and fill in your data:**

```typescript
// lib/problems.ts — add inside the `problems` object:

'your-problem-slug': {
  slug: 'your-problem-slug',           // URL-safe slug (lowercase, hyphens)
  title: 'Your Problem Title',          // Display title
  number: 10,                           // LeetCode problem number
  difficulty: 'Medium',                 // 'Easy' | 'Medium' | 'Hard'
  tags: ['Array', 'Dynamic Programming'], // Algorithmic tags
  description: 'Brief one-line description of the problem.',
  leetcodeUrl: 'https://leetcode.com/problems/your-problem-slug/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int yourMethod(int[] nums) {
        // Your Java solution here
        return 0;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int yourMethod(vector<int>& nums) {
        // Your C++ solution here
        return 0;
    }
};`,
    },
  ],
  sections: [
    {
      id: 'problem',
      title: 'Problem Statement',
      content: `<p>Problem description in HTML...</p>`,
    },
    {
      id: 'intuition',
      title: 'Intuition',
      content: `<p>Explain the key insight...</p>`,
    },
    {
      id: 'approach',
      title: 'Approach',
      content: `<p>Step-by-step approach...</p>`,
    },
    {
      id: 'walkthrough',
      title: 'Dry Run / Walkthrough',
      content: `<p>Trace through an example...</p>`,
    },
    {
      id: 'complexity',
      title: 'Complexity',
      content: `<p><strong>Time:</strong> O(N)</p><p><strong>Space:</strong> O(1)</p>`,
    },
    {
      id: 'learnings',
      title: 'Key Learnings',
      content: `<ul><li>Learning point 1</li><li>Learning point 2</li></ul>`,
    },
  ],
  // Optional: annotation for the code solution
  annotationTarget: {
    start: 'first line of interesting code',
    end: 'last line of interesting code',
    explanation: 'Why this code is the key insight...',
  },
},
```

**Important rules:**
- The `slug` must match the object key exactly
- Sections with `id: 'problem'` should always be first
- HTML content uses inline styles with CSS variable references
- The `annotationTarget` is optional — only add if there's a notable code insight

---

### Step 2: Create Animation Component in `components/animations/`

Create a new file: `components/animations/YourProblemAnimation.tsx`

**Copy this template:**

```tsx
'use client';

import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

export default function YourProblemAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useGSAP(() => {
    const tl = gsap.timeline({
      paused: true,
      onComplete: () => setIsPlaying(false),
    });

    // ─── BUILD YOUR ANIMATION STEPS HERE ───
    //
    // Example: animate array elements appearing
    // tl.from('.item', { opacity: 0, y: 20, stagger: 0.1, duration: 0.4 });
    //
    // Example: highlight a pointer moving
    // tl.to('.pointer', { x: 60, duration: 0.5, ease: 'power2.inOut' });
    //
    // Example: show a result
    // tl.to('.result', { opacity: 1, scale: 1, duration: 0.3 });

    tlRef.current = tl;
  }, { scope: containerRef });

  const play = () => {
    setIsPlaying(true);
    tlRef.current?.play();
  };

  const reset = () => {
    setIsPlaying(false);
    tlRef.current?.restart().pause();
  };

  const setSpeed = (speed: number) => {
    tlRef.current?.timeScale(speed);
  };

  return (
    <div ref={containerRef}>
      {/* ─── VISUALIZATION AREA ─── */}
      <div className="gsap-animation-container">
        <div className="p-6 min-h-[250px] flex items-center justify-center">
          {/* Your visual elements go here */}
          {/* Use className like "item", "pointer", "result" to target with GSAP */}
          <p className="text-text-body text-sm">
            Your animation visualization renders here
          </p>
        </div>

        {/* ─── CONTROLS ─── */}
        <div className="gsap-controls">
          <button onClick={play} disabled={isPlaying}>
            <span className="material-symbols-outlined text-sm">play_arrow</span>
            Play
          </button>
          <button onClick={reset}>
            <span className="material-symbols-outlined text-sm">restart_alt</span>
            Reset
          </button>
          <button onClick={() => setSpeed(1)}>1x</button>
          <button onClick={() => setSpeed(2)}>2x</button>
          <button onClick={() => setSpeed(0.5)}>0.5x</button>
        </div>
      </div>
    </div>
  );
}
```

**Tips for building animations:**
- Use `gsap.timeline()` for sequential steps
- Use `.stagger` for array/list elements
- Use labels (`tl.addLabel('step2')`) for navigation
- Colors should use CSS variables: `var(--accent-orange)`, `var(--text-heading)`
- Test with `tl.play()` in dev tools console

---

### Step 3: Register in `lib/animationMap.ts`

Add ONE line to the `animationMap` object:

```typescript
// lib/animationMap.ts

export const animationMap: Record<string, () => Promise<{ default: AnimationEntry }>> = {
  'two-sum': () => import('@/components/animations/TwoSumAnimation'),
  'palindrome-number': () => import('@/components/animations/PalindromeNumberAnimation'),
  // ... existing entries ...

  // ✅ ADD THIS LINE:
  'your-problem-slug': () => import('@/components/animations/YourProblemAnimation'),
};
```

---

### Step 4: That's It — The Dynamic Route Auto-Discovers It!

```
┌─────────────────────────────────────────────────────────────────┐
│  WHY NO EXTRA WORK IS NEEDED:                                    │
│                                                                 │
│  • app/problems/[slug]/page.tsx already handles ANY slug        │
│    - getProblemBySlug(slug) finds your new problem              │
│    - hasAnimationComponent(slug) enables visualization          │
│    - generateStaticParams() auto-includes it in SSG             │
│                                                                 │
│  • app/problems/page.tsx already shows ALL problems             │
│    - getAllProblems() returns your new one                       │
│    - filterProblems() includes it in search/filter              │
│                                                                 │
│  • No new route file needed                                     │
│  • No config changes needed                                     │
│  • No deployment changes needed                                 │
└─────────────────────────────────────────────────────────────────┘
```

**Verify it works:**
1. Run `npm run dev`
2. Visit `http://localhost:3000/problems` → your problem appears in the grid
3. Click it → full problem page with all sections
4. Scroll to "Visualization" → your animation loads

---

## Adding a New Page

### Example: Adding `/resources` page

```
1. Create the file:
   app/resources/page.tsx

2. Write the component:
```

```tsx
// app/resources/page.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Resources — intCP',
  description: 'Helpful resources for algorithm learning.',
};

export default function ResourcesPage() {
  return (
    <main className="max-w-container mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold text-text-heading mb-6">Resources</h1>
      <p className="text-text-body">Your content here...</p>
    </main>
  );
}
```

```
3. Add to Navigation (optional):
   Edit components/Navigation.tsx → add to NAV_LINKS array:
   { href: '/resources', label: 'Resources' }

4. If auth-protected, add to middleware:
   const isProtectedRoute = createRouteMatcher(['/saved(.*)', '/resources(.*)']);

5. Done! Visit /resources
```

---

## Adding a New Provider

### Example: Adding a theme provider

```
1. Create the provider:
   components/ThemeProvider.tsx

2. Wrap in layout.tsx (inside existing providers):
```

```tsx
// app/layout.tsx
<ClerkProvider>
  <ToastProvider>
    <ThemeProvider>       {/* ← New provider */}
      <Navigation />
      <PageTransition />
      <main>{children}</main>
      <Footer />
      <Toast />
    </ThemeProvider>
  </ToastProvider>
</ClerkProvider>
```

**Provider nesting order matters:**
```
ClerkProvider        ← Outermost (auth needed by everything)
  └── ToastProvider  ← Toasts can be triggered from anywhere
       └── ThemeProvider  ← Theme affects rendering
            └── Components
```

---

## Deployment to Vercel

### Prerequisites

```
┌─────────────────────────────────────────────────────────────┐
│  Environment Variables (set in Vercel Dashboard):            │
│                                                             │
│  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = pk_live_...            │
│  CLERK_SECRET_KEY = sk_live_...                             │
│  TURSO_DATABASE_URL = libsql://your-db.turso.io            │
│  TURSO_AUTH_TOKEN = your-auth-token                         │
│                                                             │
│  NEXT_PUBLIC_CLERK_SIGN_IN_URL = /sign-in                  │
│  NEXT_PUBLIC_CLERK_SIGN_UP_URL = /sign-up                  │
└─────────────────────────────────────────────────────────────┘
```

### Deployment Steps

```
1. Push to GitHub:
   git add .
   git commit -m "Add new problem: your-problem-slug"
   git push origin main

2. Vercel auto-deploys from main branch
   OR
   npx vercel --prod  (manual deploy)

3. Vercel runs:
   npm run build
     → generates static pages for all problems (SSG)
     → bundles client components
     → creates serverless functions for Server Actions

4. Your new problem is live at:
   https://your-app.vercel.app/problems/your-problem-slug
```

### Build Output Breakdown

```
┌─────────────────────────────────────────────────────────────────┐
│  Route                              │ Type    │ Size            │
├─────────────────────────────────────┼─────────┼─────────────────┤
│  /                                  │ Static  │ HTML + JS chunk │
│  /problems                          │ Static  │ HTML + JS chunk │
│  /problems/two-sum                  │ Static  │ HTML + JS chunk │
│  /problems/palindrome-number        │ Static  │ HTML + JS chunk │
│  /problems/[...9 total]             │ Static  │ pre-rendered    │
│  /saved                             │ Dynamic │ Server-rendered │
│  /sign-in/[[...sign-in]]            │ Static  │ Clerk widget    │
│  /sign-up/[[...sign-up]]            │ Static  │ Clerk widget    │
│  middleware                          │ Edge    │ runs every req  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Quick Reference: File Locations

| Task | File to Edit |
|------|-------------|
| Add a problem's data | `lib/problems.ts` |
| Create animation visuals | `components/animations/NewAnimation.tsx` |
| Register animation | `lib/animationMap.ts` |
| Add nav link | `components/Navigation.tsx` → NAV_LINKS |
| Protect a route | `middleware.ts` → createRouteMatcher |
| Change colors/theme | `app/globals.css` → `:root` variables |
| Add Tailwind utility | `tailwind.config.ts` → theme.extend |
| Add new provider | `app/layout.tsx` → nest in body |
| Add env variable | `.env.local` + Vercel dashboard |
| Change metadata | Each `page.tsx` → `export const metadata` |

---

## Scaling Considerations

### Performance
- **Static pages (SSG):** Problem detail pages are pre-rendered at build time. Adding 100 problems = 100 static HTML files. Fast for users, zero server cost.
- **Dynamic imports:** Each animation is a separate chunk. 50 animations = 50 lazy chunks, but users only download the one they visit.
- **Database queries:** `getSavedProblems()` queries by `user_id`. Add an index on `(user_id, created_at)` if save counts grow large.

### Content Management
- Currently all problem data lives in `lib/problems.ts`. For 50+ problems, consider:
  - MDX files in a `/content` directory
  - A headless CMS (Sanity, Contentlayer)
  - A database table for problem metadata

### Authentication
- Clerk handles scaling automatically (rate limiting, session management)
- For social features (comments, ratings), extend the Turso schema

### Caching
- Static pages are cached at CDN edge (Vercel)
- `/saved` is dynamic but could use `revalidateTag()` for ISR
- Server Actions don't cache by default (fresh data on every call)
