# 04 — GSAP, Dynamic Loading & Theming

> How animations are loaded on-demand, how the design system flows from CSS variables to Tailwind to components, and how GSAP powers the interactive visualizations.

---

## How `[slug]/page.tsx` Reads the URL Parameter

```
URL: /problems/two-sum
           ↓
Next.js Dynamic Route: app/problems/[slug]/page.tsx
           ↓
params promise resolves: { slug: "two-sum" }
```

```typescript
// The page receives params as a Promise (Next.js 15 pattern)
export default async function ProblemDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;  // ← "two-sum"

  const problem = getProblemBySlug(slug);  // Look up in lib/problems.ts
  if (!problem) notFound();                // 404 if invalid slug

  const hasAnimation = hasAnimationComponent(slug);  // Check animationMap
  // ...render page
}
```

**Key insight:** The `[slug]` folder name creates a dynamic route segment. Next.js extracts the URL part and passes it via `params`.

---

## The AnimationMap Registry Pattern

```
┌─────────────────────────────────────────────────────────────────────┐
│  lib/animationMap.ts — The Central Registry                          │
│                                                                     │
│  Maps: problem slug → lazy import function                          │
│                                                                     │
│  'two-sum'           → () => import('.../TwoSumAnimation')          │
│  'palindrome-number' → () => import('.../PalindromeNumberAnimation')│
│  'valid-palindrome'  → () => import('.../ValidPalindromeAnimation') │
│  'reverse-string'    → () => import('.../ReverseStringAnimation')   │
│  'max-consecutive-ones' → () => import('.../MaxConsecutiveOnes...')  │
│  'maximum-average-subarray-i' → () => import('.../MaxAverage...')   │
│  'minimum-size-subarray-sum'  → () => import('.../MinSize...')      │
│  'maximum-number-of-vowels...' → () => import('.../MaxVowels...')   │
│  'longest-substring-without...' → () => import('.../Longest...')    │
│                                                                     │
│  Helper functions:                                                   │
│    hasAnimationComponent(slug) → boolean                            │
│    isValidSlug(slug) → boolean                                       │
└─────────────────────────────────────────────────────────────────────┘
```

**Why this pattern?**
1. **Lazy loading** — Animation components are large (GSAP logic, SVG data). They're only downloaded when the user visits that specific problem page.
2. **Single source of truth** — Adding a new animation = one line in this file.
3. **Server-side checkable** — `hasAnimationComponent()` runs in Server Components to decide whether to render the visualization section.

---

## DynamicAnimation.tsx — The Bridge Component

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  [slug]/page.tsx (Server Component)                                         │
│    │                                                                        │
│    │  Renders: <DynamicAnimation problemSlug="two-sum" />                   │
│    │                                                                        │
│    ▼                                                                        │
│  DynamicAnimation.tsx (Client Component — 'use client')                     │
│    │                                                                        │
│    │  1. Look up loader: animationMap["two-sum"]                            │
│    │  2. If no loader exists → return null (no visualization)               │
│    │  3. Create dynamic component:                                          │
│    │                                                                        │
│    │     const AnimationComponent = dynamic(loader, {                       │
│    │       ssr: false,              ← IMPORTANT: never server-render        │
│    │       loading: () => <div>Loading visualization...</div>               │
│    │     });                                                                │
│    │                                                                        │
│    │  4. Render: <AnimationComponent problemSlug={slug} />                  │
│    │                                                                        │
│    ▼                                                                        │
│  TwoSumAnimation.tsx (Client Component — loaded on demand)                  │
│    • Uses GSAP, useRef, useEffect                                           │
│    • Requires browser DOM (that's why ssr: false)                           │
│    • Renders interactive visualization                                      │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Why `ssr: false`?**
- GSAP manipulates the DOM directly (`gsap.to(element, {...})`)
- It references browser APIs (`window`, `document`, `requestAnimationFrame`)
- Server-rendering would crash because those APIs don't exist in Node.js
- `next/dynamic` with `ssr: false` ensures the component only loads in the browser

---

## Theming: CSS Variables → Tailwind → Components

### Step 1: CSS Variables Defined in `globals.css`

```css
:root {
  /* Colors */
  --bg-main: #fdf6e3;            /* Solarized Light background */
  --bg-card: #eee8d5;            /* Card/surface background */
  --text-body: #657b83;          /* Body text */
  --text-heading: #073642;       /* Heading text */
  --accent-orange: #ea580c;      /* Primary accent */
  --accent-orange-hover: #c2410c;/* Hover state */
  --border-color: #d5cabd;       /* Borders */

  /* Spacing */
  --container-max: 1100px;
  --container-pad: 24px;
  --nav-height: 64px;

  /* Border Radius */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;

  /* Shadows */
  --shadow-card: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
  --shadow-card-hover: 0 4px 16px rgba(234,88,12,0.12), 0 2px 6px rgba(0,0,0,0.04);
}
```

### Step 2: Tailwind Config References the Variables

```typescript
// tailwind.config.ts
theme: {
  extend: {
    colors: {
      bg: {
        main: 'var(--bg-main)',        // → bg-bg-main class
        card: 'var(--bg-card)',        // → bg-bg-card class
      },
      text: {
        body: 'var(--text-body)',      // → text-text-body class
        heading: 'var(--text-heading)',// → text-text-heading class
      },
      accent: {
        orange: 'var(--accent-orange)',         // → bg-accent-orange class
        'orange-hover': 'var(--accent-orange-hover)',
      },
      border: {
        DEFAULT: 'var(--border-color)',// → border-border class
      },
    },
    borderRadius: {
      sm: 'var(--radius-sm)',
      md: 'var(--radius-md)',
      lg: 'var(--radius-lg)',
    },
    maxWidth: {
      container: 'var(--container-max)',  // → max-w-container class
    },
    boxShadow: {
      card: 'var(--shadow-card)',          // → shadow-card class
      'card-hover': 'var(--shadow-card-hover)',
    },
  },
}
```

### Step 3: Components Use Tailwind Classes

```tsx
// In any component:
<div className="bg-bg-card border-border rounded-lg shadow-card text-text-body">
  <h2 className="text-text-heading">Title</h2>
  <button className="bg-accent-orange hover:bg-accent-orange-hover text-white rounded-md">
    Save
  </button>
</div>
```

### The Cascade Effect

```
┌────────────────────────────────────────────────────────────────────┐
│                  CHANGE ONE CSS VARIABLE                            │
│                                                                    │
│  :root { --accent-orange: #ea580c; }                               │
│                     ↓ change to ↓                                   │
│  :root { --accent-orange: #2563eb; }  ← Now blue!                 │
│                                                                    │
│  AUTOMATICALLY UPDATES:                                            │
│    • bg-accent-orange → all buttons turn blue                      │
│    • text-accent-orange → all accent text turns blue               │
│    • border-accent-orange → all accent borders turn blue           │
│    • hover:bg-accent-orange-hover → hover states                   │
│    • --shadow-card-hover references orange → shadows change         │
│                                                                    │
│  Zero component changes needed! The cascade handles it.            │
└────────────────────────────────────────────────────────────────────┘
```

---

## How `useGSAP` from `@gsap/react` Works

```
┌─────────────────────────────────────────────────────────────────────┐
│  The useGSAP Hook — Safe Animation Lifecycle Management             │
│                                                                     │
│  import { useGSAP } from '@gsap/react';                             │
│  import gsap from 'gsap';                                           │
│                                                                     │
│  function TwoSumAnimation() {                                       │
│    const containerRef = useRef<HTMLDivElement>(null);                │
│    const tlRef = useRef<gsap.core.Timeline | null>(null);           │
│                                                                     │
│    useGSAP(() => {                                                  │
│      // This callback runs AFTER the DOM is ready                   │
│      // Everything inside is auto-cleaned on unmount                │
│                                                                     │
│      const tl = gsap.timeline({ paused: true });                    │
│      tl.to('.box', { x: 100, duration: 1 })                        │
│        .to('.box', { rotation: 360, duration: 0.5 });               │
│                                                                     │
│      tlRef.current = tl;  // Store for play/reset controls          │
│                                                                     │
│    }, { scope: containerRef });                                      │
│    //    ^^^^^^^^^^^^^^^^^^^^^                                       │
│    //    SCOPE: limits GSAP selectors to this container              │
│    //    '.box' only matches elements INSIDE containerRef            │
│                                                                     │
│    return <div ref={containerRef}>...</div>;                         │
│  }                                                                  │
└─────────────────────────────────────────────────────────────────────┘
```

### Key Features of useGSAP:

| Feature | Explanation |
|---------|-------------|
| **Scope** | `{ scope: containerRef }` means all GSAP selectors (`.box`, `.arrow`) are scoped to that container. No accidental global selections. |
| **Auto-cleanup** | When the component unmounts, all GSAP animations created inside the callback are automatically killed. No memory leaks. |
| **Timing** | Runs after React has committed DOM changes (like `useLayoutEffect` but GSAP-aware). |
| **Dependencies** | Pass `{ dependencies: [data] }` to re-run when data changes. |

### Timeline Management Pattern

```typescript
// Store timeline ref for external controls
const tlRef = useRef<gsap.core.Timeline | null>(null);

useGSAP(() => {
  const tl = gsap.timeline({ paused: true, repeat: 0 });
  // ... add tweens ...
  tlRef.current = tl;
}, { scope: containerRef });

// Control functions exposed to UI buttons:
const play = () => tlRef.current?.play();
const reset = () => tlRef.current?.restart().pause();
const setSpeed = (speed: number) => tlRef.current?.timeScale(speed);
```

---

## The Animation Component Contract

```typescript
// lib/animationMap.ts defines the interface:
export interface AnimationComponentProps {
  problemSlug: string;
  containerRef?: React.RefObject<HTMLDivElement>;
}
```

### What Every Animation Component Must Provide:

```
┌──────────────────────────────────────────────────────────────┐
│  Animation Component Contract                                 │
│                                                              │
│  1. Accept { problemSlug, containerRef? } props              │
│  2. Render visualization inside a container div              │
│  3. Use useGSAP with scope for cleanup safety                │
│  4. Provide control buttons:                                 │
│     • ▶ Play   — starts/resumes the animation               │
│     • ⟲ Reset  — returns to initial state                    │
│     • 1x/2x   — speed controls                              │
│  5. Use CSS classes from globals.css:                         │
│     • .gsap-animation-container                              │
│     • .gsap-controls                                         │
│  6. Respect prefers-reduced-motion                           │
│  7. Be a Client Component ('use client')                     │
│  8. Export as default (for dynamic() import)                 │
└──────────────────────────────────────────────────────────────┘
```

### Example Animation Structure:

```tsx
'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import type { AnimationComponentProps } from '@/lib/animationMap';

export default function TwoSumAnimation({ problemSlug }: AnimationComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useGSAP(() => {
    const tl = gsap.timeline({ paused: true });

    // Step 1: Show array
    tl.from('.array-item', { opacity: 0, y: 20, stagger: 0.1 });

    // Step 2: Highlight current element
    tl.to('.array-item-0', { backgroundColor: '#ea580c', color: '#fff' });

    // Step 3: Show complement lookup
    tl.to('.hashmap', { opacity: 1, duration: 0.3 });

    // ... more steps ...

    tlRef.current = tl;
  }, { scope: containerRef });

  return (
    <div ref={containerRef} className="gsap-animation-container">
      {/* Visualization area */}
      <div className="p-6">
        {/* Array elements, pointers, hash map visual */}
      </div>

      {/* Controls */}
      <div className="gsap-controls">
        <button onClick={() => tlRef.current?.play()}>▶ Play</button>
        <button onClick={() => tlRef.current?.restart().pause()}>⟲ Reset</button>
        <button onClick={() => tlRef.current?.timeScale(2)}>2x</button>
      </div>
    </div>
  );
}
```

---

## The Full Dynamic Loading Flow

```
User visits /problems/two-sum
         │
         ▼
[slug]/page.tsx (Server Component)
         │
         │  hasAnimationComponent('two-sum') → true
         │
         │  Renders: <DynamicAnimation problemSlug="two-sum" />
         │
         ▼
DynamicAnimation.tsx (Client Component)
         │
         │  animationMap['two-sum'] → loader function exists
         │
         │  const Component = dynamic(loader, { ssr: false })
         │
         │  Initial render: "Loading visualization..."
         │
         │  Browser downloads: TwoSumAnimation.tsx chunk
         │
         ▼
TwoSumAnimation.tsx loads in browser
         │
         │  useGSAP creates timeline
         │  DOM elements render
         │  Controls appear
         │
         ▼
User sees interactive animation with play/reset/speed controls
```

**Bundle impact:** Each animation is a separate JavaScript chunk. Users visiting `/problems/palindrome-number` never download the Two Sum animation code.

---

## How the HeroAnimation Works (Word Cycling)

```
┌──────────────────────────────────────────────────────────┐
│  components/HeroAnimation.tsx                             │
│                                                          │
│  Displays:  "intCP = [cycling word]"                     │
│                                                          │
│  Words cycle through:                                    │
│    "Understanding"                                       │
│    "Thought Processes"                                   │
│    "Multiple Approaches"                                 │
│    "Growing Together"                                    │
│                                                          │
│  GSAP Timeline:                                          │
│    1. Fade in word (opacity 0→1, y 20→0)                │
│    2. Hold for 2 seconds                                 │
│    3. Fade out word (opacity 1→0, y 0→-20)              │
│    4. Switch to next word                                │
│    5. Repeat infinitely                                  │
│                                                          │
│  Also animates:                                          │
│    • Logo entrance (scale in)                            │
│    • Equals sign fade-in                                 │
│    • Underline width expansion                           │
└──────────────────────────────────────────────────────────┘
```
