# 2. Next.js App Router & Routing

Next.js is a framework built on top of React. It adds routing (pages), server-side rendering, and a ton of optimizations that React alone doesn't provide.

## How Routing Works — Files = URLs

In Next.js App Router, **your folder structure IS your URL structure**:

```
app/
├── page.tsx            → localhost:3000/
├── about/
│   └── page.tsx        → localhost:3000/about
├── problems/
│   ├── page.tsx        → localhost:3000/problems
│   └── [slug]/
│       └── page.tsx    → localhost:3000/problems/ANY-TEXT-HERE
├── lets-talk/
│   └── page.tsx        → localhost:3000/lets-talk
└── progress/
    └── page.tsx        → localhost:3000/progress
```

**The rule:** Every folder that contains a `page.tsx` becomes a URL route.

---

## Special Files in Next.js

| File | Purpose |
|------|---------|
| `page.tsx` | The main content of a route — what the user sees |
| `layout.tsx` | Wraps pages in shared UI (nav, footer) — persists between navigations |
| `loading.tsx` | Shown while the page is loading (streaming) |
| `not-found.tsx` | Custom 404 page |
| `error.tsx` | Custom error boundary |
| `middleware.ts` | Runs BEFORE every request (auth checks, redirects) |

---

## layout.tsx — The Persistent Shell

```tsx
// app/layout.tsx — This wraps EVERY page in the app

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <Navigation />         {/* Always visible */}
        <main>{children}</main> {/* ← The current page renders here */}
        <Footer />             {/* Always visible */}
      </body>
    </html>
  );
}
```

When you navigate from `/problems` to `/lets-talk`:
- The `Navigation` and `Footer` stay in place (no re-render)
- Only `{children}` swaps out with the new page content
- This is why navigation feels instant!

---

## Dynamic Routes — `[slug]`

### The Problem

You have 9 problems. You don't want 9 separate files.

### The Solution

```
app/problems/[slug]/page.tsx
```

The `[slug]` folder name means: "Capture whatever text is in this URL position and give it to me as a variable called `slug`."

```tsx
// app/problems/[slug]/page.tsx

export default async function ProblemPage({ params }) {
  const { slug } = await params;
  // If URL is /problems/target-pair-match
  // then slug = "target-pair-match"
  
  const problem = getProblemBySlug(slug);
  
  if (!problem) {
    notFound();  // Shows 404 page
  }
  
  return <h1>{problem.title}</h1>;
}
```

### generateStaticParams — Pre-building Pages

```tsx
// This tells Next.js: "Here are ALL possible slugs. Pre-build them."
export async function generateStaticParams() {
  const problems = getAllProblems();
  return problems.map((p) => ({ slug: p.slug }));
}
// Result: Next.js builds HTML for all 9 problems at deploy time
// Users get instant page loads because the HTML already exists!
```

---

## Server Components vs Client Components

### Server Components (Default)

```tsx
// This is a Server Component (no "use client" at the top)
// It runs on the server during the build or at request time

export default async function ProblemsPage() {
  // ✅ Can fetch data directly
  const problems = await db.execute("SELECT * FROM problems");
  
  // ✅ Can access environment variables
  const apiKey = process.env.SECRET_KEY;
  
  // ✅ Can use async/await at the top level
  const user = await currentUser();
  
  // ❌ Cannot use useState, useEffect, onClick, etc.
  
  return <div>{/* render data */}</div>;
}
```

### Client Components

```tsx
"use client";  // ← This magic line makes it a Client Component

import { useState } from "react";

export default function Counter() {
  // ✅ Can use hooks (useState, useEffect)
  const [count, setCount] = useState(0);
  
  // ✅ Can handle events (onClick, onChange)
  // ✅ Can use browser APIs (window, document)
  
  // ❌ Cannot be async
  // ❌ Cannot directly access databases or env vars
  
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

### The Pattern: Server Shell + Client Islands

```tsx
// page.tsx (Server Component) — fetches data
export default async function Page() {
  const data = await fetchData();  // Runs on server
  
  return (
    <div>
      <h1>Static Heading</h1>        {/* Server-rendered HTML */}
      <InteractiveWidget data={data} /> {/* Client island */}
    </div>
  );
}

// InteractiveWidget.tsx (Client Component) — handles clicks
"use client";
export default function InteractiveWidget({ data }) {
  const [active, setActive] = useState(false);
  return <button onClick={() => setActive(!active)}>...</button>;
}
```

---

## Server Actions — Backend Functions Called from the Frontend

```tsx
// actions/bookmarks.ts
"use server";  // ← All functions in this file run on the SERVER

import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";

export async function saveProblem(slug: string) {
  const { userId } = await auth();  // Check who's logged in
  
  if (!userId) {
    return { success: false, error: "Not logged in" };
  }
  
  await db.execute({
    sql: "INSERT INTO saved_problems (user_id, problem_slug) VALUES (?, ?)",
    args: [userId, slug],
  });
  
  return { success: true };
}
```

From a Client Component, you call it like a normal function:

```tsx
"use client";
import { saveProblem } from "@/actions/bookmarks";

function SaveButton({ slug }) {
  async function handleSave() {
    const result = await saveProblem(slug);
    // Under the hood, this sends a POST request to the server
    // The server runs the function and returns the result
  }
  
  return <button onClick={handleSave}>Save</button>;
}
```

---

## Middleware — The Gatekeeper

```tsx
// middleware.ts — runs BEFORE every page load

import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Define which routes require login
const isProtectedRoute = createRouteMatcher(["/progress(.*)", "/account(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();  // If not logged in → redirect to /sign-in
  }
});
```

**Flow:**
```
User visits /progress
    ↓
Middleware checks: Is /progress protected? YES
    ↓
Is user logged in? 
  NO → Redirect to /sign-in
  YES → Allow through to the page
```

---

## Metadata — SEO & Page Titles

```tsx
// Static metadata
export const metadata = {
  title: "Problems — intCP",
  description: "Browse algorithm walkthroughs",
};

// Dynamic metadata (for [slug] pages)
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const problem = getProblemBySlug(slug);
  return {
    title: `${problem.title} — intCP`,
    description: problem.description,
  };
}
```

This controls what appears in the browser tab and in Google search results.

---

## Key Imports You'll See Everywhere

```tsx
import Link from "next/link";           // Client-side navigation (no page reload)
import { notFound } from "next/navigation";  // Trigger 404
import { usePathname } from "next/navigation";  // Get current URL path
import { useRouter } from "next/navigation";    // Programmatic navigation
import type { Metadata } from "next";           // Type for metadata export
```
