# 01 — Architecture & Dependency Map

> **intCP** — Interactive Algorithm Visualization Platform  
> Next.js 15 App Router · React 19 · Tailwind CSS v4 · Clerk Auth · Turso DB · GSAP

---

## Directory Tree

```
next-app/
├── app/                          # App Router pages & layouts
│   ├── layout.tsx                # Root layout (Server Component)
│   ├── page.tsx                  # Home page (Server Component)
│   ├── globals.css               # Design tokens + base styles
│   ├── favicon.ico
│   ├── about/
│   │   └── page.tsx              # About page (Server Component)
│   ├── com-talks/
│   │   └── page.tsx              # COM TALKS page (Server Component)
│   ├── problems/
│   │   ├── page.tsx              # Problem list (Client Component)
│   │   └── [slug]/
│   │       ├── page.tsx          # Problem detail (Server Component)
│   │       └── ProblemContentSections.tsx  # Scroll-reveal sections (Client)
│   ├── saved/
│   │   └── page.tsx              # Saved problems (Server Component)
│   ├── sign-in/
│   │   └── [[...sign-in]]/
│   │       └── page.tsx          # Clerk sign-in catch-all
│   └── sign-up/
│       └── [[...sign-up]]/
│           └── page.tsx          # Clerk sign-up catch-all
│
├── components/                   # Reusable UI components
│   ├── Navigation.tsx            # Auth-aware navbar (Client)
│   ├── BookmarkButton.tsx        # Save button + GSAP (Client)
│   ├── Toast.tsx                 # Toast renderer (Client)
│   ├── ToastProvider.tsx         # Toast context provider (Client)
│   ├── CodeTabs.tsx              # Tabbed code display (Client)
│   ├── TableOfContents.tsx       # Scroll-spy sidebar TOC (Client)
│   ├── ScrollProgress.tsx        # Scroll progress bar (Client)
│   ├── Annotation.tsx            # Expandable annotation (Client)
│   ├── HeroAnimation.tsx         # GSAP word cycling hero (Client)
│   ├── PageTransition.tsx        # Route transition overlay (Client)
│   ├── DynamicAnimation.tsx      # Dynamic animation loader (Client)
│   ├── Footer.tsx                # Footer (Server Component)
│   └── animations/              # GSAP animation components
│       ├── TwoSumAnimation.tsx
│       ├── PalindromeNumberAnimation.tsx
│       ├── ValidPalindromeAnimation.tsx
│       ├── ReverseStringAnimation.tsx
│       ├── MaxConsecutiveOnesAnimation.tsx
│       ├── MaxAverageSubarrayAnimation.tsx
│       ├── MinSizeSubarraySumAnimation.tsx
│       ├── MaxVowelsAnimation.tsx
│       └── LongestSubstringAnimation.tsx
│
├── lib/                          # Shared utilities & data
│   ├── problems.ts              # Problem data + filter functions
│   ├── animationMap.ts          # Slug → dynamic import registry
│   └── db.ts                    # Turso database client singleton
│
├── actions/                     # Server Actions
│   └── bookmarks.ts             # saveProblem, getSavedProblems
│
├── middleware.ts                # Clerk route protection
├── tailwind.config.ts           # Tailwind CSS variable theme
├── next.config.ts               # Next.js configuration
├── tsconfig.json                # TypeScript config
├── package.json                 # Dependencies & scripts
└── public/                      # Static assets
    ├── file.svg
    ├── globe.svg
    ├── next.svg
    ├── vercel.svg
    └── window.svg
```

---

## File-by-File Dependency Map

### `middleware.ts`
| Field | Detail |
|-------|--------|
| Purpose | Protects `/saved` route via Clerk auth |
| Imports | `@clerk/nextjs/server` |
| Exports | Default middleware function |
| Data Impact | Blocks unauthenticated requests before they reach pages |

### `app/layout.tsx`
| Field | Detail |
|-------|--------|
| Purpose | Root layout — wraps entire app in providers |
| Imports | `@clerk/nextjs`, `ToastProvider`, `Toast`, `Navigation`, `PageTransition`, `Footer`, `globals.css`, `next/font/google` |
| Exports | `RootLayout`, `metadata` |
| Data Impact | Provides Clerk auth context + toast notifications to all children |

### `app/page.tsx`
| Field | Detail |
|-------|--------|
| Purpose | Home page with hero animation and feature cards |
| Imports | `next/link`, `HeroAnimation` |
| Exports | `HomePage`, `metadata` |
| Data Impact | Static content, no data fetching |

### `app/problems/page.tsx`
| Field | Detail |
|-------|--------|
| Purpose | Filterable list of all problems (Client Component) |
| Imports | `@/lib/problems` (getAllProblems, filterProblems) |
| Exports | `ProblemsPage` |
| Data Impact | Reads problem data from `lib/problems.ts` at build time |

### `app/problems/[slug]/page.tsx`
| Field | Detail |
|-------|--------|
| Purpose | Dynamic problem detail page with SSG |
| Imports | `@/lib/problems`, `@/lib/animationMap`, `ScrollProgress`, `BookmarkButton`, `CodeTabs`, `Annotation`, `TableOfContents`, `DynamicAnimation`, `ProblemContentSections` |
| Exports | `ProblemDetailPage`, `generateStaticParams`, `generateMetadata` |
| Data Impact | Reads problem by slug, checks animation availability |

### `app/saved/page.tsx`
| Field | Detail |
|-------|--------|
| Purpose | Auth-gated saved problems page |
| Imports | `@/actions/bookmarks` (getSavedProblems), `@/lib/problems` (getProblemBySlug) |
| Exports | `SavedPage`, `metadata` |
| Data Impact | Fetches user's saved slugs from Turso DB |

### `components/Navigation.tsx`
| Field | Detail |
|-------|--------|
| Purpose | Auth-aware navigation bar with mobile menu |
| Imports | `@clerk/nextjs` (useUser, UserButton, SignInButton), `next/navigation` |
| Exports | `Navigation` |
| Data Impact | Reads auth state to show/hide "Saved" link and Login/UserButton |

### `components/BookmarkButton.tsx`
| Field | Detail |
|-------|--------|
| Purpose | Save-problem button with GSAP animation |
| Imports | `@clerk/nextjs` (useUser, useClerk), `gsap`, `@/components/ToastProvider`, `@/actions/bookmarks` |
| Exports | `BookmarkButton` |
| Data Impact | Calls `saveProblem` Server Action → writes to Turso DB |

### `components/DynamicAnimation.tsx`
| Field | Detail |
|-------|--------|
| Purpose | Bridge between problem page and animation component |
| Imports | `next/dynamic`, `@/lib/animationMap` |
| Exports | `DynamicAnimation` |
| Data Impact | Dynamically imports animation component (SSR disabled) |

### `components/ToastProvider.tsx`
| Field | Detail |
|-------|--------|
| Purpose | React context for toast notifications |
| Imports | React (createContext, useContext, useState) |
| Exports | `ToastProvider`, `useToast` hook |
| Data Impact | In-memory toast state, auto-dismiss timers |

### `components/Toast.tsx`
| Field | Detail |
|-------|--------|
| Purpose | Renders active toast notifications |
| Imports | `@/components/ToastProvider` (useToast) |
| Exports | `Toast` |
| Data Impact | Reads toast state from context |

### `lib/problems.ts`
| Field | Detail |
|-------|--------|
| Purpose | Problem data store with interfaces and filter logic |
| Imports | None (self-contained) |
| Exports | `ProblemData`, `ProblemSection`, `CodeSolution`, `problems`, `getAllProblems`, `getProblemBySlug`, `filterProblems` |
| Data Impact | Source of truth for all 9 problem definitions |

### `lib/animationMap.ts`
| Field | Detail |
|-------|--------|
| Purpose | Registry mapping slug → dynamic animation import |
| Imports | Component types from `@/components/animations/*` (lazy) |
| Exports | `animationMap`, `hasAnimationComponent`, `isValidSlug`, `AnimationComponentProps` |
| Data Impact | Controls which slugs get visualization sections |

### `lib/db.ts`
| Field | Detail |
|-------|--------|
| Purpose | Turso database client singleton |
| Imports | `@libsql/client` |
| Exports | `db` |
| Data Impact | Connection to remote Turso SQLite database |

### `actions/bookmarks.ts`
| Field | Detail |
|-------|--------|
| Purpose | Server Actions for bookmark CRUD |
| Imports | `@clerk/nextjs/server`, `@/lib/db` |
| Exports | `saveProblem`, `getSavedProblems`, `BookmarkResult` |
| Data Impact | INSERT/SELECT on `saved_problems` table |

### `tailwind.config.ts`
| Field | Detail |
|-------|--------|
| Purpose | Maps CSS variables to Tailwind utility classes |
| Imports | `tailwindcss` types |
| Exports | Tailwind `Config` object |
| Data Impact | Defines design system tokens for all components |

### `app/globals.css`
| Field | Detail |
|-------|--------|
| Purpose | CSS custom properties (design tokens) + base styles |
| Imports | `tailwindcss` |
| Exports | CSS variables used throughout the app |
| Data Impact | Single source of truth for colors, spacing, shadows |

---

## Rendering Model: Server vs Client Components

```
┌─────────────────────────────────────────────────────────┐
│              SERVER COMPONENTS (default)                 │
│                                                         │
│  app/layout.tsx          app/page.tsx                    │
│  app/problems/[slug]/page.tsx   app/saved/page.tsx      │
│  app/about/page.tsx      app/com-talks/page.tsx         │
│  app/sign-in/.../page.tsx  app/sign-up/.../page.tsx     │
│  components/Footer.tsx                                  │
│  actions/bookmarks.ts    lib/db.ts                      │
│  lib/problems.ts         lib/animationMap.ts            │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│         CLIENT COMPONENTS ('use client')                 │
│                                                         │
│  app/problems/page.tsx (search/filter state)            │
│  components/Navigation.tsx (useUser, useState)          │
│  components/BookmarkButton.tsx (useUser, gsap)          │
│  components/Toast.tsx + ToastProvider.tsx (context)      │
│  components/CodeTabs.tsx (tab switching)                 │
│  components/TableOfContents.tsx (scroll spy)            │
│  components/ScrollProgress.tsx (scroll position)        │
│  components/Annotation.tsx (expand/collapse)            │
│  components/HeroAnimation.tsx (GSAP animations)         │
│  components/PageTransition.tsx (route events)           │
│  components/DynamicAnimation.tsx (next/dynamic)         │
│  components/animations/*.tsx (GSAP, DOM refs)           │
│  app/problems/[slug]/ProblemContentSections.tsx         │
└─────────────────────────────────────────────────────────┘
```

**Rule of thumb:** If a component uses `useState`, `useEffect`, `useRef`, browser APIs, or event handlers, it needs `'use client'`. Everything else stays as a Server Component for zero-JS delivery.

---

## ASCII Dependency Flow Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                          BROWSER REQUEST                                  │
│                     (user visits /problems/two-sum)                       │
└──────────────────────┬───────────────────────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                          MIDDLEWARE.TS                                    │
│                                                                          │
│   • Clerk middleware runs on EVERY request (matcher config)              │
│   • Checks: Is this route protected? (/saved only)                      │
│   • If protected + unauthenticated → redirect to sign-in                │
│   • Otherwise → pass through to Next.js routing                         │
└──────────────────────┬───────────────────────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                         ROOT LAYOUT                                       │
│                      (app/layout.tsx)                                     │
│                                                                          │
│   html → body → ClerkProvider → ToastProvider                            │
│                    ├── Navigation (Client)                                │
│                    ├── PageTransition (Client)                            │
│                    ├── main → {children} ← page content here             │
│                    ├── Footer (Server)                                    │
│                    └── Toast (Client)                                     │
└──────────────────────┬───────────────────────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                     PAGE COMPONENT                                        │
│              (app/problems/[slug]/page.tsx)                               │
│                                                                          │
│   • Server Component: fetches problem data from lib/problems.ts          │
│   • Checks animationMap for visualization availability                   │
│   • Renders: ScrollProgress, BookmarkButton, CodeTabs,                   │
│              Annotation, TableOfContents, DynamicAnimation               │
└──────────────────────┬───────────────────────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   CLIENT COMPONENTS                                       │
│                                                                          │
│   BookmarkButton ──→ saveProblem() Server Action                         │
│   DynamicAnimation ──→ animationMap[slug] ──→ lazy load .tsx             │
│   Navigation ──→ useUser() ──→ show/hide links                           │
│   Toast ──→ ToastProvider context                                        │
└──────────────────────┬───────────────────────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                  SERVER ACTIONS + DATABASE                                │
│                                                                          │
│   actions/bookmarks.ts                                                   │
│     ├── auth() ← Clerk server auth (verifies JWT)                        │
│     └── db.execute() ← Turso client (lib/db.ts)                         │
│                    │                                                      │
│                    ▼                                                      │
│          ┌─────────────────┐       ┌───────────────────┐                │
│          │  Turso (LibSQL) │       │   Clerk Backend   │                │
│          │  saved_problems │       │   (JWT verify)    │                │
│          └─────────────────┘       └───────────────────┘                │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## Key Dependency Chains (Quick Reference)

```
1. Auth Flow:
   Browser → middleware.ts → @clerk/nextjs/server → Clerk API

2. Bookmark Flow:
   BookmarkButton → saveProblem() → auth() + db.execute() → Turso

3. Animation Flow:
   [slug]/page.tsx → animationMap → DynamicAnimation → next/dynamic → TwoSumAnimation.tsx

4. Theme Flow:
   globals.css (:root vars) → tailwind.config.ts (references vars) → Tailwind classes → Components

5. Toast Flow:
   Any component → useToast().showToast() → ToastProvider state → Toast.tsx renders
```
