# 06 — Feature Runtime & Interaction Lifecycle

> How the system behaves dynamically when a real user interacts with it. Each section traces the exact journey from human action to screen pixels.

---

## A. The "How a Problem Displays" Lifecycle (Page Load)

**Scenario:** A user types `localhost:3000/problems/two-sum` into their browser and hits Enter.

### The Journey from Raw Data to Screen Pixels

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  STEP 1: URL SLUG ENTERED                                                    │
│                                                                             │
│  Browser sends GET request: /problems/two-sum                               │
│                                                                             │
│  Next.js matches this to: app/problems/[slug]/page.tsx                      │
│  The [slug] segment captures: "two-sum"                                     │
└──────────────────────────┬──────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  STEP 2: SERVER COMPONENT READS PARAMETERS                                   │
│                                                                             │
│  // Inside app/problems/[slug]/page.tsx (runs on the SERVER)                │
│  const { slug } = await params;      // slug = "two-sum"                    │
│                                                                             │
│  Think of this like opening a filing cabinet:                               │
│  "Give me the folder labeled two-sum"                                       │
└──────────────────────────┬──────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  STEP 3: FETCH PROBLEM DATA FROM lib/problems.ts                             │
│                                                                             │
│  const problem = getProblemBySlug("two-sum");                               │
│                                                                             │
│  This returns the FULL problem object:                                      │
│  {                                                                          │
│    slug: "two-sum",                                                         │
│    title: "Two Sum",                                                        │
│    number: 1,                                                               │
│    difficulty: "Easy",                                                      │
│    tags: ["Array", "Hash Table"],                                           │
│    solutions: [ {java code}, {cpp code} ],                                  │
│    sections: [                                                              │
│      { id: "problem", title: "Problem Statement", content: "<p>..." },      │
│      { id: "intuition", title: "Intuition", content: "<p>..." },            │
│      { id: "approach", title: "Approach", content: "<p>..." },              │
│      { id: "walkthrough", title: "Dry Run", content: "<p>..." },            │
│      { id: "complexity", title: "Complexity", content: "<p>..." },          │
│      { id: "learnings", title: "Key Learnings", content: "<ul>..." },       │
│    ],                                                                       │
│    annotationTarget: { start, end, explanation }                             │
│  }                                                                          │
│                                                                             │
│  If slug doesn't match any problem → notFound() → 404 page                 │
└──────────────────────────┬──────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  STEP 4: SERVER COMPONENT RENDERS THE LAYOUT FRAMEWORK                       │
│                                                                             │
│  The page.tsx (Server Component) builds the HTML structure:                  │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────┐                │
│  │  <ScrollProgress />          ← Client island (progress bar)              │
│  │                                                                          │
│  │  <article>                                                               │
│  │    <nav>Home > Problems > Two Sum</nav>  ← Breadcrumb (static HTML)      │
│  │                                                                          │
│  │    <header>                                                               │
│  │      [Easy] [#1] <BookmarkButton />  ← Client island                    │
│  │      <h1>Two Sum</h1>                                                    │
│  │    </header>                                                              │
│  │                                                                          │
│  │    <ProblemContentSections />  ← Client island (scroll-reveal)           │
│  │      Renders each section's HTML content                                 │
│  │                                                                          │
│  │    <CodeTabs solutions={[java, cpp]} />  ← Client island                │
│  │                                                                          │
│  │    <Annotation explanation="..." />  ← Client island                    │
│  │                                                                          │
│  │    <DynamicAnimation problemSlug="two-sum" />  ← Client island          │
│  │  </article>                                                              │
│  │                                                                          │
│  │  <aside>                                                                 │
│  │    <TableOfContents items={[...]} />  ← Client island                   │
│  │  </aside>                                                                │
│  └─────────────────────────────────────────────────────────┘                │
│                                                                             │
│  The SERVER sends this as pre-rendered HTML to the browser.                 │
│  Static parts are immediately visible (title, text, code).                  │
│  Client Component "islands" are marked with special hydration markers.      │
└──────────────────────────┬──────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  STEP 5: CLIENT COMPONENT ISLANDS HYDRATE                                    │
│                                                                             │
│  After the HTML arrives, the browser downloads JavaScript bundles and        │
│  "hydrates" each Client Component island:                                   │
│                                                                             │
│  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────────┐       │
│  │ ScrollProgress   │  │ BookmarkButton    │  │ CodeTabs            │       │
│  │                  │  │                   │  │                     │       │
│  │ • Attaches       │  │ • Connects to     │  │ • useState for      │       │
│  │   scroll event   │  │   Clerk (useUser) │  │   active tab        │       │
│  │   listener       │  │ • Ready to call   │  │ • Click handlers    │       │
│  │ • Starts         │  │   saveProblem()   │  │   for tab switching │       │
│  │   tracking %     │  │ • GSAP refs ready │  │ • Copy button       │       │
│  └─────────────────┘  └──────────────────┘  └─────────────────────┘       │
│                                                                             │
│  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────────┐       │
│  │ TableOfContents  │  │ Annotation        │  │ DynamicAnimation    │       │
│  │                  │  │                   │  │                     │       │
│  │ • Creates        │  │ • useState for    │  │ • Lazy-loads the    │       │
│  │   Intersection   │  │   expanded/       │  │   TwoSumAnimation  │       │
│  │   Observer       │  │   collapsed       │  │   chunk from server │       │
│  │ • Scroll spy     │  │ • Toggle handler  │  │ • GSAP timeline     │       │
│  │   starts working │  │   ready           │  │   initializes       │       │
│  └─────────────────┘  └──────────────────┘  └─────────────────────┘       │
│                                                                             │
│  RESULT: The page is now fully interactive.                                 │
│  Static HTML was visible in <100ms. Interactivity arrives in ~500ms.        │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Summary Flow (Compact)

```
URL "two-sum" → [slug]/page.tsx → getProblemBySlug() → Server HTML rendered
    → Browser paints static content → JS bundles download → Client islands hydrate
    → Page is fully interactive
```

---

## B. The "Scrolling Down" Interaction Lifecycle

**Scenario:** User is reading the Two Sum walkthrough and scrolls down through the page content.

Three systems activate simultaneously as the user scrolls:

### B1. Scroll Progress Bar

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  components/ScrollProgress.tsx                                                │
│                                                                             │
│  WHAT THE USER SEES:                                                        │
│  ════════════════════► (orange gradient bar growing at the very top)         │
│                                                                             │
│  HOW IT WORKS:                                                              │
│                                                                             │
│  ┌──────────────────────────────────────────────────────────┐               │
│  │  1. LISTEN: window "scroll" event fires                  │               │
│  │                                                          │               │
│  │  2. CALCULATE:                                           │               │
│  │     scrollTop = window.scrollY                           │               │
│  │     // How far user has scrolled from the top            │               │
│  │                                                          │               │
│  │     docHeight = document.scrollHeight - window.innerHeight│              │
│  │     // Total scrollable distance                         │               │
│  │                                                          │               │
│  │     percentage = (scrollTop / docHeight) * 100           │               │
│  │     // 0% at top, 100% at bottom                         │               │
│  │                                                          │               │
│  │  3. UPDATE: Set the bar's CSS width                      │               │
│  │     <div style={{ width: `${percentage}%` }} />          │               │
│  │                                                          │               │
│  │  4. OPTIMIZE: Uses requestAnimationFrame                 │               │
│  │     (prevents 60+ calculations per second from           │               │
│  │      causing performance jank)                           │               │
│  └──────────────────────────────────────────────────────────┘               │
│                                                                             │
│  VISUAL:                                                                    │
│  User at top:    [                                              ] 0%        │
│  User at middle: [═══════════════════════════                   ] 50%       │
│  User at bottom: [══════════════════════════════════════════════] 100%      │
└─────────────────────────────────────────────────────────────────────────────┘
```

### B2. Scroll Spy Table of Contents

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  components/TableOfContents.tsx                                               │
│                                                                             │
│  WHAT THE USER SEES:                                                        │
│  A sidebar listing that highlights whichever section you're reading:         │
│                                                                             │
│    Problem Statement                                                        │
│    Intuition              ← currently reading (orange, bold)                 │
│    Approach                                                                 │
│    Dry Run                                                                  │
│    Complexity                                                               │
│    Code Solutions                                                           │
│                                                                             │
│  HOW THE INTERSECTION OBSERVER WORKS:                                       │
│                                                                             │
│  ┌──────────────────────────────────────────────────────────┐               │
│  │                                                          │               │
│  │  1. SETUP (on mount):                                    │               │
│  │     Create an IntersectionObserver that watches each     │               │
│  │     <section id="intuition">, <section id="approach">, etc.              │
│  │                                                          │               │
│  │  2. THRESHOLD:                                           │               │
│  │     rootMargin: '-80px 0px -60% 0px'                     │               │
│  │                                                          │               │
│  │     This means: "Tell me when a section enters the       │               │
│  │     area starting 80px below the top of the viewport     │               │
│  │     and ending 60% up from the bottom."                  │               │
│  │                                                          │               │
│  │     Basically: "Which section is in the TOP 40% of       │               │
│  │     the visible screen?"                                 │               │
│  │                                                          │               │
│  │  3. CALLBACK FIRES:                                      │               │
│  │     When a section enters/leaves that zone, the          │               │
│  │     observer tells us which section is visible.          │               │
│  │                                                          │               │
│  │     setActiveId("intuition")                             │               │
│  │                                                          │               │
│  │  4. CSS UPDATES:                                         │               │
│  │     The TOC link for "intuition" gets:                   │               │
│  │       • text-accent-orange (orange text)                 │               │
│  │       • border-accent-orange (orange left border)        │               │
│  │       • font-medium (bold weight)                        │               │
│  │                                                          │               │
│  │     All other links get neutral styling.                 │               │
│  │                                                          │               │
│  └──────────────────────────────────────────────────────────┘               │
│                                                                             │
│  VISUAL — What the browser "sees":                                          │
│                                                                             │
│  ┌─────────── VIEWPORT ───────────┐                                         │
│  │  ┌── 80px dead zone ──────┐   │                                         │
│  │  │                         │   │                                         │
│  │  ├── OBSERVATION ZONE ─────┤   │  ← IntersectionObserver watches here   │
│  │  │                         │   │                                         │
│  │  │   [INTUITION section]   │   │  ← "This section is active!"           │
│  │  │                         │   │                                         │
│  │  ├─── 60% dead zone ──────┤   │                                         │
│  │  │                         │   │                                         │
│  │  └────────────────────────┘   │                                         │
│  └────────────────────────────────┘                                         │
└─────────────────────────────────────────────────────────────────────────────┘
```

### B3. GSAP Scroll-Reveal Animations

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  app/problems/[slug]/ProblemContentSections.tsx                               │
│                                                                             │
│  WHAT THE USER SEES:                                                        │
│  As they scroll down, each new section fades in and slides up smoothly.      │
│  Content appears to "reveal" itself as you approach it.                      │
│                                                                             │
│  HOW IT WORKS:                                                              │
│                                                                             │
│  ┌──────────────────────────────────────────────────────────┐               │
│  │                                                          │               │
│  │  1. INITIAL STATE (before scroll):                       │               │
│  │     Each section starts with these CSS classes:          │               │
│  │       opacity: 0          (invisible)                    │               │
│  │       transform: translateY(16px)  (shifted 16px down)   │               │
│  │                                                          │               │
│  │  2. INTERSECTION OBSERVER:                               │               │
│  │     A separate observer watches each .problem-section    │               │
│  │     rootMargin: '0px 0px -10% 0px'                       │               │
│  │     threshold: 0.1                                       │               │
│  │                                                          │               │
│  │     "Tell me when 10% of the section has entered the     │               │
│  │      bottom 90% of the viewport"                         │               │
│  │                                                          │               │
│  │  3. TRIGGER:                                             │               │
│  │     When the section crosses the threshold:              │               │
│  │     → Add class "revealed" to the element                │               │
│  │     → Unobserve it (animation only happens once)         │               │
│  │                                                          │               │
│  │  4. CSS TRANSITION PLAYS:                                │               │
│  │     .problem-section.revealed {                          │               │
│  │       opacity: 1;              (fade in)                 │               │
│  │       transform: translateY(0); (slide up to position)   │               │
│  │       transition: all 500ms ease-out;                    │               │
│  │     }                                                    │               │
│  │                                                          │               │
│  └──────────────────────────────────────────────────────────┘               │
│                                                                             │
│  TIMELINE:                                                                  │
│                                                                             │
│  User scrolls down...                                                       │
│     │                                                                       │
│     │  Section enters viewport bottom                                       │
│     │         │                                                             │
│     │         ▼                                                             │
│     │  Observer fires → adds "revealed" class                               │
│     │         │                                                             │
│     │         ▼                                                             │
│     │  CSS transition: 500ms                                                │
│     │  [invisible, shifted] ──────────────► [visible, in position]          │
│     │                                                                       │
│     │  Observer disconnects from this section (one-time animation)          │
│     ▼                                                                       │
│  Next section waiting below...                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### All Three Working Together

```
User scrolls from 0% to 50% of the page:

  PROGRESS BAR:      [═══════════════════════════         ] 50%
  TABLE OF CONTENTS: "Approach" highlighted in orange
  SCROLL REVEAL:     "Complexity" section fading in from below

All three systems run independently, using different browser APIs:
  • Progress bar: scroll event + requestAnimationFrame
  • TOC: IntersectionObserver (rootMargin focused on top)
  • Reveal: IntersectionObserver (rootMargin focused on bottom)
```

---

## C. The "UI Button Clicks" State Changes

**Scenario:** User interacts with local UI elements that DON'T contact the server.

### C1. Language Tab Switching (CodeTabs.tsx)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  WHAT THE USER SEES:                                                        │
│  ┌──────────────────────────────────────────────┐                           │
│  │  [Java]  [C++]                    [Copy]     │  ← Tab bar                │
│  │  ─────────────────────────────────────────── │                           │
│  │  class Solution {                             │                           │
│  │      public int[] twoSum(int[] nums...) {     │  ← Java code visible     │
│  │          Map<Integer, Integer> map = ...       │                           │
│  │      }                                        │                           │
│  │  }                                            │                           │
│  └──────────────────────────────────────────────┘                           │
│                                                                             │
│  USER CLICKS "C++" TAB                                                      │
│         │                                                                   │
│         ▼                                                                   │
│  ┌──────────────────────────────────────────────────────────┐               │
│  │                                                          │               │
│  │  1. onClick fires: setActiveIndex(1)                     │               │
│  │                                                          │               │
│  │  2. React state changes:                                 │               │
│  │     activeIndex: 0 → 1                                   │               │
│  │                                                          │               │
│  │  3. Component re-renders:                                │               │
│  │     • Java tab button: remove "active" class             │               │
│  │     • C++ tab button: add "active" class (orange border) │               │
│  │     • Java code panel: className "code-tab-content"      │               │
│  │       (display: none via CSS)                            │               │
│  │     • C++ code panel: className "code-tab-content active"│               │
│  │       (display: block via CSS)                           │               │
│  │                                                          │               │
│  │  4. NO SERVER CONTACT. Pure local state change.          │               │
│  │     React just swaps which <div> is visible.             │               │
│  │                                                          │               │
│  └──────────────────────────────────────────────────────────┘               │
│                                                                             │
│  AFTER:                                                                     │
│  ┌──────────────────────────────────────────────┐                           │
│  │  [Java]  [C++]                    [Copy]     │                           │
│  │  ─────────────────────────────────────────── │                           │
│  │  class Solution {                             │                           │
│  │  public:                                      │  ← C++ code visible now  │
│  │      vector<int> twoSum(vector<int>& nums...) │                           │
│  │      }                                        │                           │
│  │  };                                           │                           │
│  └──────────────────────────────────────────────┘                           │
│                                                                             │
│  KEY INSIGHT: Both code blocks are ALWAYS in the DOM.                       │
│  The CSS just shows/hides them. This is why switching feels instant —       │
│  there's no network request, no data fetching, just a CSS class toggle.     │
└─────────────────────────────────────────────────────────────────────────────┘
```

### C2. Copy-to-Clipboard Button

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  USER CLICKS [Copy] BUTTON                                                  │
│         │                                                                   │
│         ▼                                                                   │
│  ┌──────────────────────────────────────────────────────────┐               │
│  │                                                          │               │
│  │  1. handleCopy() fires                                   │               │
│  │                                                          │               │
│  │  2. Get the currently visible code:                      │               │
│  │     const activeCode = solutions[activeIndex].code;      │               │
│  │     // Gets the raw Java or C++ string                   │               │
│  │                                                          │               │
│  │  3. Call the browser's Clipboard API:                    │               │
│  │     await navigator.clipboard.writeText(activeCode);     │               │
│  │                                                          │               │
│  │     This puts the code text into the user's              │               │
│  │     system clipboard (like Ctrl+C).                      │               │
│  │                                                          │               │
│  │  4. Update local state:                                  │               │
│  │     setCopied(true);                                     │               │
│  │                                                          │               │
│  │  5. Button text changes:                                 │               │
│  │     "Copy" → "Copied!"                                   │               │
│  │                                                          │               │
│  │  6. Schedule reset:                                      │               │
│  │     setTimeout(() => setCopied(false), 2000);            │               │
│  │                                                          │               │
│  │     After 2 seconds, button reverts to "Copy"            │               │
│  │                                                          │               │
│  └──────────────────────────────────────────────────────────┘               │
│                                                                             │
│  TIMELINE:                                                                  │
│                                                                             │
│  t=0ms     User clicks [Copy]                                               │
│  t=1ms     navigator.clipboard.writeText(code) runs                         │
│  t=5ms     setCopied(true) → button shows "Copied!"                         │
│  t=2000ms  setTimeout fires → setCopied(false) → button shows "Copy"        │
│                                                                             │
│  SECURITY NOTE:                                                             │
│  navigator.clipboard requires HTTPS or localhost.                           │
│  If it fails (e.g., permissions denied), the catch block silently fails.    │
│  The user just won't see "Copied!" — no crash, no error displayed.          │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## D. The "Bookmark / Save Click & Storage" Lifecycle

**Scenario:** An authenticated user clicks the bookmark icon on the Two Sum problem page.

### Complete Data Flow (6 Stages)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  ╔═══════════════════════════════════════════════════════════════════════╗   │
│  ║  STAGE 1: TRIGGER                                                    ║   │
│  ╚═══════════════════════════════════════════════════════════════════════╝   │
│                                                                             │
│  The user sees a small bookmark/ribbon SVG icon next to the problem title.  │
│                                                                             │
│  ┌────────────┐                                                             │
│  │  [Easy] #1 │  🔖 ← This is the BookmarkButton                          │
│  │  Two Sum   │                                                             │
│  └────────────┘                                                             │
│                                                                             │
│  User clicks it. The handleClick() callback fires inside                    │
│  components/BookmarkButton.tsx (a Client Component).                        │
│                                                                             │
└──────────────────────────┬──────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  ╔═══════════════════════════════════════════════════════════════════════╗   │
│  ║  STAGE 2: AUTH INTERCEPTION                                          ║   │
│  ╚═══════════════════════════════════════════════════════════════════════╝   │
│                                                                             │
│  The button FIRST checks if Clerk has finished loading:                     │
│                                                                             │
│    const { isSignedIn, isLoaded } = useUser();                              │
│                                                                             │
│    if (!isLoaded) return;        ← "Clerk still booting, wait..."           │
│                                                                             │
│  Then it checks auth status:                                                │
│                                                                             │
│    if (!isSignedIn) {                                                       │
│      openSignIn();               ← Opens Clerk's sign-in modal window       │
│      return;                     ← Stops here. No server call made.         │
│    }                                                                        │
│                                                                             │
│  ┌─────────── IF NOT SIGNED IN ───────────┐                                │
│  │                                         │                                │
│  │  Clerk Modal appears:                   │                                │
│  │  ┌─────────────────────────────┐       │                                │
│  │  │      Sign in to intCP       │       │                                │
│  │  │  ┌───────────────────────┐  │       │                                │
│  │  │  │  Email: _____________ │  │       │                                │
│  │  │  │  Password: __________ │  │       │                                │
│  │  │  │  [Sign In]            │  │       │                                │
│  │  │  └───────────────────────┘  │       │                                │
│  │  └─────────────────────────────┘       │                                │
│  │                                         │                                │
│  │  After signing in, user must click      │                                │
│  │  the bookmark again.                    │                                │
│  └─────────────────────────────────────────┘                                │
│                                                                             │
│  ┌─────────── IF SIGNED IN ───────────────┐                                │
│  │  Proceed to Stage 3...                  │                                │
│  └─────────────────────────────────────────┘                                │
│                                                                             │
└──────────────────────────┬──────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  ╔═══════════════════════════════════════════════════════════════════════╗   │
│  ║  STAGE 3: THE SECURE HANDSHAKE (Server Action Call)                   ║   │
│  ╚═══════════════════════════════════════════════════════════════════════╝   │
│                                                                             │
│  The frontend calls the Server Action:                                      │
│                                                                             │
│    const result = await saveProblem("two-sum");                              │
│                                                                             │
│  WHAT HAPPENS UNDER THE HOOD:                                               │
│                                                                             │
│    Browser ─── POST /__next/action ──────► Next.js Server                   │
│                                                                             │
│    • Next.js serializes the function call into a POST request               │
│    • The request includes the session cookie (set by Clerk)                 │
│    • The server receives it and runs actions/bookmarks.ts                   │
│    • The function executes in Node.js (NOT in the browser)                  │
│                                                                             │
│  On the server, FIRST thing that happens:                                   │
│                                                                             │
│    const { userId } = await auth();                                          │
│                                                                             │
│    • Clerk's server SDK reads the session cookie                            │
│    • Verifies the JWT cryptographic signature                               │
│    • Returns the verified userId (e.g., "user_2xK9abc...")                  │
│    • If invalid/expired → returns { success: false, error: "Auth..." }      │
│                                                                             │
│  WHY DOUBLE-CHECK AUTH?                                                     │
│  The client checked isSignedIn, but a malicious user could bypass the       │
│  client-side check. The server NEVER trusts the client — it always          │
│  verifies independently. This is called "defense in depth."                 │
│                                                                             │
└──────────────────────────┬──────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  ╔═══════════════════════════════════════════════════════════════════════╗   │
│  ║  STAGE 4: DATABASE INSERTION                                         ║   │
│  ╚═══════════════════════════════════════════════════════════════════════╝   │
│                                                                             │
│  The server-side code communicates with the Turso database:                 │
│                                                                             │
│    const id = crypto.randomUUID();                                           │
│    //  generates: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"                    │
│                                                                             │
│    await db.execute({                                                        │
│      sql: 'INSERT INTO saved_problems (id, user_id, problem_slug)            │
│            VALUES (?, ?, ?)',                                                │
│      args: [id, userId, "two-sum"],                                          │
│    });                                                                       │
│                                                                             │
│  CONNECTION PATH:                                                           │
│                                                                             │
│    Next.js Server ──── HTTPS/WebSocket ────► Turso Cloud Database           │
│    (Vercel)            (encrypted)            (LibSQL / SQLite)              │
│                                                                             │
│  THE DATABASE NOW CONTAINS:                                                 │
│  ┌────────────────────────────────────────────────────────────────────┐     │
│  │  id                                    │ user_id        │ slug     │     │
│  │  a1b2c3d4-e5f6-7890-abcd-ef12345...   │ user_2xK9abc  │ two-sum  │     │
│  └────────────────────────────────────────────────────────────────────┘     │
│                                                                             │
│  WHAT IF ALREADY SAVED? (UNIQUE constraint)                                 │
│  If this user already saved "two-sum", the INSERT throws:                   │
│    "UNIQUE constraint failed: saved_problems.user_id, saved_problems.slug"  │
│  We CATCH this and return: { success: true, alreadySaved: true }            │
│  (Not an error — the user's intent is already fulfilled.)                   │
│                                                                             │
└──────────────────────────┬──────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  ╔═══════════════════════════════════════════════════════════════════════╗   │
│  ║  STAGE 5: STATE RETURN                                               ║   │
│  ╚═══════════════════════════════════════════════════════════════════════╝   │
│                                                                             │
│  The Server Action returns a clean typed response:                          │
│                                                                             │
│    interface BookmarkResult {                                                │
│      success: boolean;           // Did the operation work?                  │
│      alreadySaved?: boolean;     // Was it already in the database?          │
│      error?: string;             // Human-readable error if failed           │
│    }                                                                        │
│                                                                             │
│  POSSIBLE RETURNS:                                                          │
│                                                                             │
│    ✓ { success: true }                     → Fresh save, first time         │
│    ✓ { success: true, alreadySaved: true } → Already existed in DB          │
│    ✗ { success: false, error: "Auth..." }  → Session expired/invalid        │
│    ✗ { success: false, error: "Failed..." }→ Database connection error      │
│                                                                             │
│  The response travels back:                                                 │
│                                                                             │
│    Turso DB ──► Server Action ──► Next.js ──► Browser (BookmarkButton)      │
│                                                                             │
│  Now the CLIENT has the result and can update the UI...                     │
│                                                                             │
└──────────────────────────┬──────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  ╔═══════════════════════════════════════════════════════════════════════╗   │
│  ║  STAGE 6: VISUAL CLIMAX (Animation + Toast)                          ║   │
│  ╚═══════════════════════════════════════════════════════════════════════╝   │
│                                                                             │
│  TWO THINGS HAPPEN SIMULTANEOUSLY:                                          │
│                                                                             │
│  ┌─────────── GSAP ANIMATION ────────────────────────────────────────┐     │
│  │                                                                    │     │
│  │  The bookmark SVG icon goes through a 3-step timeline:            │     │
│  │                                                                    │     │
│  │  t=0ms    SCALE UP                                                │     │
│  │           gsap.to(svgRef, { scale: 1.2, duration: 150ms })        │     │
│  │           Icon grows 20% larger                                   │     │
│  │                                                                    │     │
│  │  t=150ms  FILL COLOR                                              │     │
│  │           gsap.to(svgRef, { fill: '#F97316', duration: 100ms })   │     │
│  │           Icon fills with orange (was transparent)                 │     │
│  │                                                                    │     │
│  │  t=250ms  ELASTIC BOUNCE BACK                                     │     │
│  │           gsap.to(svgRef, { scale: 1.0, ease: 'elastic.out' })    │     │
│  │           Icon bounces back to normal size with a satisfying       │     │
│  │           spring/wobble effect (400ms)                            │     │
│  │                                                                    │     │
│  │  VISUAL:                                                           │     │
│  │    🔖 → 🔖(big) → 🧡(big, orange) → 🧡(normal, bouncy)          │     │
│  │                                                                    │     │
│  └────────────────────────────────────────────────────────────────────┘     │
│                                                                             │
│  ┌─────────── TOAST NOTIFICATION ─────────────────────────────────────┐    │
│  │                                                                    │     │
│  │  showToast("Problem saved to your references.", "success");        │     │
│  │                                                                    │     │
│  │  What happens inside ToastProvider:                                │     │
│  │                                                                    │     │
│  │  1. Generate unique ID: crypto.randomUUID()                        │     │
│  │  2. Add toast to state array: setToasts([...toasts, newToast])     │     │
│  │  3. Schedule auto-dismiss: setTimeout(remove, 4000ms)              │     │
│  │                                                                    │     │
│  │  The Toast.tsx component sees the new toast and renders:           │     │
│  │                                                                    │     │
│  │    ┌────────────────────────────────────────┐                      │     │
│  │    │  ✓  Problem saved to your references.  │  ← Slides in from   │     │
│  │    └────────────────────────────────────────┘    bottom-right      │     │
│  │                                                                    │     │
│  │  After 4 seconds:                                                  │     │
│  │    Toast slides out (CSS animation: toastOut)                      │     │
│  │    Removed from state array                                        │     │
│  │                                                                    │     │
│  │  OR: User clicks the toast to dismiss it early.                    │     │
│  │    onClick → dismissToast(id) → clearTimeout → remove from state   │     │
│  │                                                                    │     │
│  └────────────────────────────────────────────────────────────────────┘     │
│                                                                             │
│  FINAL STATE:                                                               │
│  • Bookmark icon is now filled orange (stays that way)                      │
│  • Toast disappeared after 4 seconds                                        │
│  • Database has the record                                                  │
│  • /saved page will now show "Two Sum" in the user's collection            │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Summary: All 4 Lifecycles at a Glance

```
┌─────────────────────────────────────────────────────────────────────┐
│  A. PAGE LOAD                                                        │
│     URL → Server Component → Data lookup → HTML → Hydrate → Ready  │
│                                                                     │
│  B. SCROLLING                                                        │
│     scroll event → 3 parallel systems:                              │
│       • Progress bar (width %)                                      │
│       • TOC highlight (IntersectionObserver)                        │
│       • Reveal animations (CSS transition on class add)             │
│                                                                     │
│  C. BUTTON CLICKS (Local)                                           │
│     • Tab switch: useState → className toggle → instant swap        │
│     • Copy: clipboard API → temporary "Copied!" → timeout reset    │
│                                                                     │
│  D. BOOKMARK (Client → Server → DB → Client)                       │
│     Click → Auth check → Server Action → Turso INSERT              │
│       → Return result → GSAP animation + Toast notification        │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Key Takeaways for Beginners

1. **Not everything hits the server.** Tab switching and copying are purely local browser operations. Only the bookmark save needs a server round-trip.

2. **IntersectionObserver is your friend.** Instead of calculating positions on every scroll frame (expensive), the browser tells YOU when elements become visible. Much more efficient.

3. **Server Components send HTML, Client Components add interactivity.** The page loads fast because most content is pre-rendered HTML. JavaScript only downloads for the interactive parts.

4. **GSAP animations target DOM refs, not React state.** This is important — GSAP directly manipulates the SVG element's `transform` and `fill` properties without causing React re-renders. That's why it feels so smooth.

5. **The toast system is a pub/sub pattern.** Any component can "publish" a toast via `showToast()`. The Toast component "subscribes" via context and renders whatever is in the queue. Components don't need to know about each other.
