# Phase 2: UI & Component Library

> **Goal:** Build the static visual elements using Shadcn UI. The app should look beautiful but remain "dumb" (no real data, no database, no auth). Everything uses hardcoded mock content.

---

## Step 1: Shadcn Component Installation

### 1.1 — Verify Shadcn is Initialized

If you ran `npx shadcn@latest init` in Phase 1, you should already have:
- `components/ui/` folder
- `lib/utils.ts` (the `cn()` helper)
- Updated `tailwind.config.ts`

### 1.2 — Install All Required Primitives

```bash
npx shadcn@latest add button card tabs badge avatar toggle progress dropdown-menu separator table
```

This copies the component source code into `components/ui/`. You now own these files.

### 1.3 — Install Animation Dependency

```bash
npm install @gsap/react gsap
```

**Verify:** Check that `components/ui/` contains: `button.tsx`, `card.tsx`, `tabs.tsx`, `avatar.tsx`, `toggle.tsx`, `progress.tsx`, `dropdown-menu.tsx`

---

## Step 2: Global Layout Shell

### 2.1 — Build the Navigation (`components/Navigation.tsx`)

Requirements:
- `'use client'` directive (needs `usePathname` for active state)
- Sticky to top with frosted glass effect: `sticky top-0 bg-background/80 backdrop-blur-xl`
- Height: `52px`
- Border bottom: `border-hairline`

Content (left to right):
- **Logo:** `int` in ink color + `CP` in primary purple
- **Nav Links:** Home, Problems, Let's Talk, My Progress
- **Theme Toggle:** Sun/Moon icon button
- **Sign In:** Purple pill button (just a link for now)

Active route detection:
```tsx
const pathname = usePathname();
const isActive = (path) => pathname === path || (path !== '/' && pathname.startsWith(path));
```

Style active links with `text-ink`, inactive with `text-ink-muted-48 hover:text-ink`.

### 2.2 — Build the Footer (`components/Footer.tsx`)

- Background: `bg-canvas-parchment`
- Border top: `border-hairline`
- Content: Copyright text + social links (GitHub, LinkedIn, Email)
- Text: `text-xs text-ink-muted-48`

### 2.3 — Wire Into Layout

```tsx
// app/layout.tsx
<body>
  <ThemeProvider ...>
    <Navigation />
    <main className="flex-1">{children}</main>
    <Footer />
  </ThemeProvider>
</body>
```

**Verify:** Every page shows the nav and footer. Clicking links navigates without page reload.

---

## Step 3: Static Page Layouts

### 3.1 — Homepage (`app/page.tsx`)

Build these sections top to bottom:

#### Hero Section
- White/dark background
- Large headline with "intCP" branding
- Animated rotating text badge (using Framer Motion `layout` prop)
- Subtitle paragraph
- Two CTA buttons: primary pill + outlined pill

```tsx
<section className="py-20 text-center">
  <h1 className="text-4xl font-extrabold">intCP <Badge>Optimize</Badge></h1>
  <p className="text-ink-muted-48 mt-4 max-w-xl mx-auto">...</p>
  <div className="flex gap-4 justify-center mt-8">
    <Link className="bg-primary text-white rounded-pill px-6 py-3">Explore</Link>
    <Link className="border border-primary text-primary rounded-pill px-6 py-3">Community</Link>
  </div>
</section>
```

#### Stats Section
- Parchment background
- Grid of 4 stat cards (Problems Explored: 450+, Walkthroughs: 9, etc.)

#### Feature Cards Section
- 2x2 grid of cards explaining what makes intCP different
- Each card: icon + title + description
- White background with hairline border

#### Pattern Cards Section
- Parchment background
- 2x2 grid of clickable cards linking to problems
- Each card: pattern label (`// Sliding Window`), problem name, short description

### 3.2 — Problems List Page (`app/problems/page.tsx`)

- `'use client'` (needs state for search/filter)
- Search input at top
- Difficulty filter buttons: All, Easy, Medium, Hard
- Grid of problem cards (3 columns on desktop)

Each card shows:
- Problem number + difficulty badge (color-coded)
- Title
- Tags (small pills)
- Links to `/problems/[slug]` (won't work yet — that's Phase 3)

**Mock data** (hardcode 5-9 problem objects directly in the file for now):

```tsx
const MOCK_PROBLEMS = [
  { slug: 'target-pair-match', title: 'Target Pair Match', number: 1, difficulty: 'Easy', tags: ['Array', 'Hash Table'] },
  { slug: 'binary-signal-streak', title: 'Binary Signal Streak', number: 485, difficulty: 'Easy', tags: ['Array'] },
  // ...
];
```

### 3.3 — Let's Talk Feed (`app/lets-talk/page.tsx`)

- Header: "Let's Talk" + subtitle
- Feed of 3-4 static post cards

#### `components/PostCard.tsx` (Client Component)

```tsx
'use client';
import { useState } from 'react';

interface PostCardProps {
  author: { name: string; initials: string };
  timestamp: string;
  problemBadge: string;
  title: string;
  content: string;
  code: string | null;
  initialVotes: number;
  replies: number;
}
```

Interactive features (all LOCAL state, no server):
- Upvote/downvote with `useState` for vote count + direction
- Reply button that toggles a textarea
- Active styling: upvoted = purple tint, downvoted = red tint

### 3.4 — My Progress Page (`app/progress/page.tsx`)

Static placeholder:
- "Welcome back" heading
- Empty state card: "No saved problems yet" with CTA

### 3.5 — About Page (`app/about/page.tsx`)

Static content:
- Hero section with intCP philosophy
- Contribution guidelines cards

---

## Step 4: Reusable Component Polish

### 4.1 — Create a `cn()` Usage Pattern

Every component that accepts `className` should use:
```tsx
<div className={cn("base-classes", className)}>
```

### 4.2 — Create a Consistent Card Pattern

```tsx
<div className="border border-hairline rounded-lg bg-canvas p-5 shadow-sm hover:shadow-md transition-shadow">
```

### 4.3 — Create a Consistent Badge Pattern

```tsx
<span className="text-xs font-medium text-primary bg-primary/5 px-2 py-0.5 rounded-full">
  Hash Map
</span>
```

### 4.4 — Create a Consistent Button Pattern

```tsx
// Primary
<button className="px-4 py-2 bg-primary text-white rounded-pill font-medium hover:bg-primary-focus transition-colors">

// Ghost
<button className="px-3 py-1.5 text-ink-muted-48 hover:text-ink hover:bg-canvas-parchment rounded-md transition-colors">

// Outline
<button className="px-4 py-2 border border-primary text-primary rounded-pill hover:bg-primary/5 transition-colors">
```

---

## Checkpoint ✓

Before moving to Phase 3, verify ALL of the following:

- [ ] Homepage renders: hero + stats + features + patterns
- [ ] Problems page shows a grid of problem cards with search + filter
- [ ] Searching filters cards in real-time (useState)
- [ ] Difficulty buttons filter correctly
- [ ] Let's Talk page shows post cards
- [ ] Upvote/downvote buttons work (local state only)
- [ ] Reply button toggles the textarea
- [ ] Progress page shows placeholder/empty state
- [ ] About page has content
- [ ] Theme toggle works on all pages
- [ ] Purple accent is consistent everywhere
- [ ] Fragment Mono font shows on code elements
- [ ] All pages are responsive (mobile + desktop)
- [ ] No TypeScript errors
- [ ] No console errors

**Only proceed to Phase 3 (Dynamic Content) when every box is checked.**
