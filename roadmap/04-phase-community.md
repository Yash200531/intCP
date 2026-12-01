# Phase 4: Community & Intelligence

> Goal: Build the social layer (Let's Talk feed), the Spaced Repetition engine (SM-2 algorithm), community mental models, and optimization leaderboards. This is the "wow factor" phase.

---

## Step 4.1 — Build the "Let's Talk" Community Feed

### `app/lets-talk/page.tsx`

A discussion feed where engineers share approaches and insights.

**Mock data structure:**
```typescript
const FEED_POSTS = [
  {
    id: '1',
    author: { name: 'Tony Stark', initials: 'TS' },
    timestamp: '2 hours ago',
    problemBadge: '#1 Target Pair Match',
    title: 'One-pass HashMap vs Two-pass — which scales better?',
    content: 'The complement lookup pattern felt elegant...',
    code: '// optional code snippet',
    upvotes: 12,
    replies: 3,
  },
];
```

### `components/PostCard.tsx` (Client Component)

Build an interactive post card with:
- Author avatar + name + timestamp
- Problem badge (purple pill)
- Post title + content + optional code block
- **Interactive** upvote/downvote (useState for vote count + direction)
- Reply button that toggles an inline textarea
- Optimistic state (instant UI update, no server call needed for mock data)

---

## Step 4.2 — Build the Spaced Repetition Engine

### Database Table

```sql
CREATE TABLE IF NOT EXISTS problem_reviews (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  problem_id TEXT NOT NULL,
  repetition INTEGER DEFAULT 0,
  interval INTEGER DEFAULT 0,
  easiness_factor REAL DEFAULT 2.5,
  next_review_date TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, problem_id)
);
```

### `actions/spaced-repetition.ts` (Server Action)

Implement the SM-2 algorithm:

```typescript
function calculateSM2(score, prevRepetition, prevInterval, prevEF) {
  // E-Factor calculation
  let ef = prevEF + (0.1 - (5 - score) * (0.08 + (5 - score) * 0.02));
  if (ef < 1.3) ef = 1.3;

  if (score >= 3) {
    // Correct: extend interval
    if (prevRepetition === 0) interval = 1;
    else if (prevRepetition === 1) interval = 6;
    else interval = Math.round(prevInterval * ef);
    repetition = prevRepetition + 1;
  } else {
    // Wrong: reset
    repetition = 0;
    interval = 1;
  }
  
  return { repetition, interval, easinessFactor: ef };
}
```

Functions to export:
- `logReview(problemId, score)` — calculates + upserts review record
- `getReviewState(problemId)` — returns current state for one problem
- `getDueReviews()` — returns all problems due for review today

---

## Step 4.3 — Build the SpacedRepTracker Component

### `components/SpacedRepTracker.tsx` (Client Component)

- 6 buttons labeled 0-5 (Blackout → Easy)
- Color-coded: red (0-1), amber (2), green (3), blue (4), purple (5)
- Calls `logReview()` server action on click
- Uses `useTransition` for non-blocking async
- Shows current interval and E-Factor in `font-fragment`
- Auth guard: redirects to `/sign-in` if not logged in

**Place in the problem detail page sidebar.**

---

## Step 4.4 — Build the Review Queue Dashboard

### `components/ReviewQueue.tsx` (Client Component)

- Shadcn Card with "Due for Review" header
- Progress bar showing completion (X of Y today)
- List of due problems with: title, pattern badge, status, "Review →" link
- Uses mock data initially, wire to `getDueReviews()` when ready

**Place on the `/progress` page above saved problems.**

---

## Step 4.5 — Add Community Mental Models to Problem Pages

### Update `components/ProblemPageContent.tsx`

Add a tabbed interface (Shadcn Tabs):
- Tab 1: "Official Walkthrough" — existing content
- Tab 2: "Community Models" — mock analogies

**Context-aware sidebar:**
- When on "Official Walkthrough" → show Table of Contents
- When on "Community Models" → show "Contribute" CTA card

### Mental Model Data (mock)

```typescript
const MENTAL_MODELS = {
  'target-pair-match': [
    { author: 'David W.', analogy: 'Think of the Hash Map like a coat check...' },
    { author: 'Elena G.', analogy: "It's like finding a matching puzzle piece..." },
  ],
};
```

---

## Step 4.6 — Build the Optimization Leaderboard

### `components/OptimizationLeaderboard.tsx` (Client Component)

A sidebar widget with Shadcn Tabs:
- Tab 1: "Space Architects" — ranked by memory efficiency (O(1), O(log N), O(N))
- Tab 2: "Community Choice" — ranked by upvote count

Each row: medal/rank + avatar + name + complexity badge (font-fragment)

**Place in the problem detail page sidebar below SpacedRepTracker.**

---

## Step 4.7 — Build the Approach Comparison Matrix

Add a new section to the "Target Pair Match" problem data:

```typescript
{
  id: 'comparison',
  title: 'Approach Comparison',
  content: `<table>...</table>`,  // HTML table with 3 approaches
}
```

Style with:
- No outer borders (minimal)
- Zebra striping (alternate row backgrounds)
- Complexity values in `font-fragment` with purple tint on the optimal row

---

## Step 4.8 — Polish & Interactive Components

### TiltedCard (3D hover effect)
- Framer Motion `useMotionValue` + `useSpring`
- Apply to problem cards on the homepage and problems list

### NavShiftTabs (animated nav indicator)
- Framer Motion `layoutId` for sliding tab indicator
- Derives active state from `usePathname()`

### HeroBadge (rotating text)
- Framer Motion `layout` prop for smooth width transitions
- RotatingText component with character-by-character stagger

---

## Final Checkpoint ✓

The complete intCP platform should have:

- [ ] Homepage with hero animation, stats, feature cards, pattern cards
- [ ] Problems list with search, filter, 3D tilt cards
- [ ] Problem detail with 2-column layout (content + sidebar)
- [ ] Tabbed view: Official Walkthrough + Community Models
- [ ] Code tabs with syntax highlighting + copy button
- [ ] GSAP algorithm visualizations with play/reset/speed
- [ ] Scroll progress bar + scroll spy Table of Contents
- [ ] Spaced Repetition tracker (SM-2 algorithm)
- [ ] Optimization leaderboard widget
- [ ] Approach comparison matrix
- [ ] Clerk auth: sign in, sign up, protected routes
- [ ] Save/bookmark system with Turso persistence
- [ ] My Progress page with review queue + saved problems
- [ ] Let's Talk community feed with interactive voting + replies
- [ ] Animated nav tabs (layoutId sliding)
- [ ] 3D tilt cards (useMotionValue)
- [ ] Rotating hero text (layout animations)
- [ ] Clean Apple-style light theme with purple accent
- [ ] Fragment Mono font for code + developer elements
- [ ] Responsive design (mobile + desktop)

---

## What's Next After This?

Once all 4 phases are complete, consider:

1. **Deploy to Vercel** — connect GitHub repo, add env vars, ship it
2. **Real-time community posts** — replace mock data with database-backed posts
3. **User-submitted mental models** — form + moderation + display
4. **Progress analytics** — charts showing review streaks and mastery over time
5. **More problems** — expand from 9 to 20+ with new algorithmic patterns

---

*You built this. You understand this. You own this. Now ship it.* 🚀
