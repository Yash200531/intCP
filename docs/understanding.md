# Understanding intCP — A Beginner's Guide

> This document explains how the entire intCP application works, written for someone who is new to web development. No prior knowledge of these frameworks is assumed.

---

## 1. The Big Picture — What's Our Tech Stack?

Think of building a web app like building a restaurant:

| Technology | Role | Restaurant Analogy |
|---|---|---|
| **Next.js** | The framework that runs everything | The restaurant building itself — the structure, the rooms, the flow |
| **React** | The UI library inside Next.js | The interior design — tables, chairs, menus, decorations |
| **Tailwind CSS** | Styling system | The paint colors, fabric choices, lighting |
| **Shadcn UI** | Pre-built beautiful components | Ready-made furniture from a premium catalog |
| **Clerk** | Authentication (login/signup) | The bouncer at the door who checks IDs |
| **Turso** | Database (stores saved problems) | The filing cabinet in the back office |
| **GSAP** | Animations | The chef's theatrical plating — makes things move and feel alive |
| **Framer Motion** | Smooth transitions | The automatic sliding doors |

### Server Components vs Client Components

This is the most important concept in Next.js:

```
SERVER COMPONENTS = The Kitchen
  - Prepares data before sending it to the browser
  - The customer (user) never sees the kitchen
  - Fast, secure, no JavaScript sent to the browser
  - Can talk to databases directly

CLIENT COMPONENTS = The Waiters
  - Interact with the customer (user) directly
  - Handle clicks, animations, form inputs
  - Run in the browser (JavaScript required)
  - Marked with "use client" at the top of the file
```

**Simple rule:** If a component needs to respond to user actions (clicks, typing, scrolling), it needs `"use client"`. If it just displays data, it can stay as a Server Component (the default).

---

## 2. How Dynamic Routing Works — The Magic of `[slug]`

### The Problem It Solves

We have 9 algorithm problems. Without dynamic routing, we'd need 9 separate page files:
```
app/problems/target-pair-match/page.tsx
app/problems/binary-signal-streak/page.tsx
app/problems/valid-palindrome/page.tsx
... (9 files!)
```

That's tedious and hard to maintain. Instead, we use ONE file:
```
app/problems/[slug]/page.tsx
```

The `[slug]` part is a **placeholder** — it matches ANY text in the URL.

### How It Works Step by Step

```
1. USER CLICKS "Target Pair Match" on the problems page
   ↓
2. BROWSER navigates to: /problems/target-pair-match
   ↓
3. NEXT.JS sees the URL matches: app/problems/[slug]/page.tsx
   It extracts: slug = "target-pair-match"
   ↓
4. THE PAGE COMPONENT receives this slug:
   
   const { slug } = await params;  // slug = "target-pair-match"
   
   ↓
5. IT LOOKS UP THE DATA:
   
   const problem = getProblemBySlug("target-pair-match");
   // Returns the full problem object from lib/problems.ts
   
   ↓
6. IF FOUND → Renders the page with that problem's data
   IF NOT FOUND → Shows a 404 error page
```

### Where Does the Data Live?

All problem data lives in `lib/problems.ts`. It's a big JavaScript object:

```typescript
export const problems = {
  'target-pair-match': {
    slug: 'target-pair-match',
    title: 'Target Pair Match',
    difficulty: 'Easy',
    sections: [ /* all the content */ ],
    solutions: [ /* Java and C++ code */ ],
  },
  'binary-signal-streak': {
    // ... another problem
  },
  // ... 9 problems total
};
```

When you visit `/problems/target-pair-match`, the page uses the slug to look up this object and render its content. **No database call needed for problem content** — it's all in the code.

### Adding a New Problem

To add a 10th problem, you only need to:
1. Add an entry to `lib/problems.ts`
2. Add an entry to `lib/animationMap.ts`
3. Create the animation component in `components/animations/`

That's it — the dynamic route auto-discovers it!

---

## 3. Interactivity — Why `"use client"` Matters

### The Rule

```
Can the user INTERACT with it?
  YES → needs "use client"
  NO  → leave it as a Server Component (default)
```

Examples:
- Problem page title and text → Server Component (just displays data)
- Upvote button → Client Component (responds to clicks)
- Spaced Repetition tracker → Client Component (tracks button presses)
- Code tabs → Client Component (switches between Java/C++)

### What Happens When You Click "Upvote"

Let's trace exactly what happens when someone clicks the upvote button on the Let's Talk page:

```
1. USER CLICKS the ▲ button
   ↓
2. REACT EVENT HANDLER fires:
   
   function handleUpvote() {
     if (userVote === 1) {
       // Already upvoted — undo it
       setVoteCount(voteCount - 1);
       setUserVote(0);
     } else {
       // Apply upvote
       setVoteCount(voteCount + 1);
       setUserVote(1);
     }
   }
   
   ↓
3. useState UPDATES:
   - voteCount: 12 → 13
   - userVote: 0 → 1
   
   ↓
4. REACT RE-RENDERS the component:
   - The number changes from "12" to "13"
   - The button turns purple (because userVote === 1)
   
   ↓
5. ALL OF THIS HAPPENS INSTANTLY IN THE BROWSER
   (No server call needed for the mock data version)
```

### What Happens When You Click "Save Problem" (Spaced Repetition)

This one DOES talk to the server:

```
1. USER CLICKS score "4" (Good)
   ↓
2. CLIENT CHECKS: Is the user logged in?
   - NO → redirect to /sign-in
   - YES → continue
   ↓
3. CLIENT CALLS SERVER ACTION:
   
   const result = await logReview("target-pair-match", 4);
   
   This line looks like a normal function call, but it actually:
   - Sends a POST request to the server
   - The server runs the function in Node.js
   
   ↓
4. SERVER VERIFIES AUTH:
   
   const { userId } = await auth();
   // Clerk checks: "Is this person really logged in?"
   
   ↓
5. SERVER RUNS SM-2 ALGORITHM:
   - Calculates: interval = 14 days
   - Calculates: new easiness factor
   
   ↓
6. SERVER WRITES TO TURSO DATABASE:
   
   INSERT INTO problem_reviews (user_id, problem_id, interval, ...)
   VALUES ('user_abc', 'target-pair-match', 14, ...)
   
   ↓
7. SERVER RETURNS RESULT to the browser:
   
   { success: true, interval: 14 }
   
   ↓
8. CLIENT UPDATES UI:
   - Shows "Next review in 14d"
   - Shows success toast notification
```

### Server Actions — The Bridge

Server Actions are the magic that lets client components talk to the server without writing API routes. They're defined with `"use server"` at the top:

```typescript
// actions/spaced-repetition.ts
"use server";

export async function logReview(problemId, score) {
  // This code runs on the SERVER
  // It can access databases, secrets, etc.
  // The client just calls it like a normal function
}
```

---

## 4. The File Structure — Where Everything Lives

```
next-app/
├── app/                      ← PAGES (routes)
│   ├── page.tsx              ← Homepage (localhost:3000/)
│   ├── layout.tsx            ← Global wrapper (nav, footer, providers)
│   ├── globals.css           ← All CSS variables and base styles
│   ├── problems/
│   │   ├── page.tsx          ← Problem list (/problems)
│   │   └── [slug]/
│   │       └── page.tsx      ← Individual problem (/problems/target-pair-match)
│   ├── lets-talk/
│   │   └── page.tsx          ← Community feed (/lets-talk)
│   ├── progress/
│   │   └── page.tsx          ← My Progress (/progress)
│   ├── sign-in/              ← Login page
│   └── sign-up/              ← Signup page
│
├── components/               ← REUSABLE UI PIECES
│   ├── Navigation.tsx        ← The top nav bar
│   ├── Footer.tsx            ← The bottom footer
│   ├── PostCard.tsx          ← A single community post
│   ├── SaveToggle.tsx        ← The bookmark button
│   ├── SpacedRepTracker.tsx  ← The 0-5 confidence buttons
│   ├── ReviewQueue.tsx       ← Daily review card
│   ├── ui/                   ← Shadcn components (don't edit these)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── tabs.tsx
│   │   └── ...
│   └── animations/           ← GSAP visualizations (one per problem)
│
├── lib/                      ← SHARED UTILITIES
│   ├── problems.ts           ← All problem data (the source of truth)
│   ├── animationMap.ts       ← Maps slugs → animation components
│   └── db.ts                 ← Turso database connection
│
├── actions/                  ← SERVER ACTIONS (backend logic)
│   ├── bookmarks.ts          ← Save/unsave problems
│   └── spaced-repetition.ts  ← SM-2 algorithm + review logging
│
└── middleware.ts             ← Runs BEFORE every page load (auth checks)
```

---

## 5. How to Modify — Your Cheat Sheet

### Changing Colors & UI

All colors are defined as CSS variables in `app/globals.css`:

```css
:root {
  --primary: #7c3aed;       /* Purple — buttons, links, accents */
  --ink: #1d1d1f;           /* Near-black — headings */
  --ink-muted-80: #333333;  /* Dark gray — body text */
  --ink-muted-48: #7a7a7a;  /* Medium gray — secondary text */
  --canvas: #ffffff;        /* White — main background */
  --canvas-parchment: #f5f5f7; /* Off-white — section backgrounds */
  --hairline: #e0e0e0;     /* Light gray — borders */
}
```

**To change the accent color from purple to blue:**
```css
--primary: #2563eb;  /* Change this one variable */
```
Every button, link, and accent in the entire app updates automatically!

### Common Tailwind Classes

```
SPACING:
  p-4        → padding on all sides (16px)
  px-6       → padding left + right (24px)
  py-8       → padding top + bottom (32px)
  mt-4       → margin top (16px)
  mb-8       → margin bottom (32px)
  gap-4      → space between flex/grid children (16px)

TEXT:
  text-sm    → small text (14px)
  text-base  → normal text (16px)
  text-lg    → large text (18px)
  text-2xl   → heading (24px)
  text-3xl   → big heading (30px)
  font-medium   → weight 500
  font-semibold → weight 600
  font-bold     → weight 700

COLORS:
  text-ink         → dark text (uses our CSS variable)
  text-ink-muted-48 → gray text
  text-primary     → purple text
  bg-canvas        → white background
  bg-canvas-parchment → off-white background
  bg-primary       → purple background
  text-white       → white text (for on purple buttons)
  border-hairline  → light gray border

LAYOUT:
  flex              → flexbox container
  items-center      → vertically center children
  justify-between   → push children to opposite ends
  gap-4             → space between children
  grid              → CSS grid container
  grid-cols-2       → 2 equal columns
  grid-cols-3       → 3 equal columns
```

### Adding a New Page

To create a page at `/resources`:

```
1. Create the folder: app/resources/
2. Create the file: app/resources/page.tsx
3. Write the component:
```

```tsx
// app/resources/page.tsx
export default function ResourcesPage() {
  return (
    <div className="max-w-container mx-auto px-6 py-12">
      <h1 className="text-2xl font-semibold text-ink">Resources</h1>
      <p className="text-ink-muted-80 mt-4">Your content here...</p>
    </div>
  );
}
```

That's it! Visit `localhost:3000/resources` and your page is live.

To add it to the navigation, edit `components/Navigation.tsx`:
```typescript
const NAV_TABS = [
  { name: 'Home', path: '/' },
  { name: 'Problems', path: '/problems' },
  { name: "Let's Talk", path: '/lets-talk' },
  { name: 'Resources', path: '/resources' },  // ← add this
  { name: 'My Progress', path: '/progress', authRequired: true },
];
```

### Fixing Layouts — Flexbox vs Grid

**Flexbox** = items in a ROW or COLUMN (one direction)
```tsx
// Row of items (horizontal)
<div className="flex items-center gap-4">
  <span>Left</span>
  <span>Right</span>
</div>

// Column of items (vertical)
<div className="flex flex-col gap-4">
  <span>Top</span>
  <span>Bottom</span>
</div>

// Push items apart
<div className="flex justify-between">
  <span>Left edge</span>
  <span>Right edge</span>
</div>
```

**Grid** = items in ROWS AND COLUMNS (two directions)
```tsx
// 3-column grid for problem cards
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  <div>Card 1</div>
  <div>Card 2</div>
  <div>Card 3</div>
</div>

// 12-column layout (problem page: content + sidebar)
<div className="grid grid-cols-12 gap-10">
  <article className="col-span-8">Main content</article>
  <aside className="col-span-4">Sidebar</aside>
</div>
```

**Responsive breakpoints:**
- No prefix = mobile (default)
- `sm:` = 640px+ (small tablets)
- `md:` = 768px+ (tablets)
- `lg:` = 1024px+ (laptops)
- `xl:` = 1280px+ (desktops)

Example: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`
- Mobile: 1 column
- Tablet: 2 columns
- Desktop: 3 columns

---

## 6. Key Concepts Summary

| Concept | One-Sentence Explanation |
|---|---|
| Server Component | Runs on the server, sends HTML to the browser. Fast, no JS shipped. |
| Client Component | Runs in the browser. Needed for clicks, animations, forms. |
| `[slug]` | A URL placeholder that matches any text. One file serves many pages. |
| `useState` | React's way of remembering things between renders (like a score). |
| Server Action | A server function that client components can call directly. |
| CSS Variable | A reusable value (`--primary: #7c3aed`) that changes everywhere at once. |
| Tailwind Class | A tiny CSS class that does one thing (`p-4` = padding 16px). |
| Middleware | Code that runs BEFORE every page load (we use it for auth checks). |
| Toast | A small notification that pops up briefly then disappears. |
| SSG | Static Site Generation — pages are pre-built at deploy time for speed. |

---

## 7. Common Tasks Quick Reference

| I want to... | Do this... |
|---|---|
| Change the purple accent | Edit `--primary` in `app/globals.css` |
| Add a new problem | Add entry to `lib/problems.ts` + `lib/animationMap.ts` |
| Add a nav link | Edit `NAV_TABS` in `components/Navigation.tsx` |
| Protect a page (require login) | Add the route to `middleware.ts` matcher |
| Show a toast notification | Call `showToast('message', 'success')` from any client component |
| Make something clickable | Add `onClick={() => ...}` and ensure the file has `"use client"` |
| Add spacing between items | Use `gap-4` (in flex/grid) or `space-y-4` (vertical stack) |
| Center something | Use `flex items-center justify-center` or `mx-auto` |
| Hide on mobile, show on desktop | Add `hidden lg:block` classes |

---

*This document was written to help you understand YOUR codebase. As you grow as a developer, refer back to it whenever you feel lost. Every expert was once a beginner who kept going.* 🚀
