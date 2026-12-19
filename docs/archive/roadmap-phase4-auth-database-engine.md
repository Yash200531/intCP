# Phase 4: The Engine (Auth & Database)

> **Goal:** Connect the app to the internet. Secure routes, handle user sessions, and permanently store Spaced Repetition data. After this phase, users can sign up, log in, save problems, and track their learning progress.

---

## Step 1: Clerk Authentication

### 1.1 — Install Clerk

```bash
npm install @clerk/nextjs
```

### 1.2 — Get Your API Keys

1. Go to https://dashboard.clerk.com
2. Create a new application (choose Email + Google for sign-in methods)
3. Copy the keys into your `.env` file:

```bash
# .env (NEVER commit this file)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_YOUR_KEY_HERE
CLERK_SECRET_KEY=sk_test_YOUR_KEY_HERE
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```

**Important:** The `NEXT_PUBLIC_` prefix means the publishable key is safe for the browser. The `CLERK_SECRET_KEY` stays server-only.

### 1.3 — Wrap the App in ClerkProvider

Update `app/layout.tsx`:

```tsx
import { ClerkProvider } from '@clerk/nextjs';

<body>
  <ThemeProvider ...>
    <ClerkProvider>
      <Navigation />
      <main>{children}</main>
      <Footer />
    </ClerkProvider>
  </ThemeProvider>
</body>
```

**Order matters:** ThemeProvider wraps ClerkProvider wraps everything else.

### 1.4 — Create Auth Pages

#### `app/sign-in/[[...sign-in]]/page.tsx`

```tsx
'use client';
import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-canvas-parchment px-4 py-20">
      <div className="w-full max-w-[400px]">
        <h1 className="text-center text-2xl font-semibold text-ink mb-2">Welcome back</h1>
        <p className="text-center text-sm text-ink-muted-48 mb-8">Sign in to your intCP account</p>
        <SignIn
          routing="path"
          path="/sign-in"
          signUpUrl="/sign-up"
          appearance={{
            variables: { colorPrimary: '#7c3aed', borderRadius: '8px' },
            elements: {
              card: 'shadow-none border border-hairline rounded-lg bg-white p-6',
              headerTitle: 'hidden',
              headerSubtitle: 'hidden',
            },
          }}
        />
      </div>
    </div>
  );
}
```

#### `app/sign-up/[[...sign-up]]/page.tsx`

Same pattern with `<SignUp>` component.

**Why `[[...sign-in]]`?** The double bracket optional catch-all lets Clerk handle its internal sub-routes (MFA, OAuth callbacks, password reset) all from one file.

### 1.5 — Update Navigation for Auth State

```tsx
'use client';
import { useUser, useClerk } from '@clerk/nextjs';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, ... } from '@/components/ui/dropdown-menu';

export default function Navigation() {
  const { isSignedIn, user } = useUser();
  const { signOut } = useClerk();

  return (
    <header>
      {/* ... logo, nav links ... */}
      
      {isSignedIn ? (
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Avatar className="h-8 w-8">
              <AvatarImage src={user.imageUrl} />
              <AvatarFallback>{user.firstName?.[0]}</AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>{user.fullName}</DropdownMenuLabel>
            <DropdownMenuItem asChild><Link href="/account">Account</Link></DropdownMenuItem>
            <DropdownMenuItem onClick={() => signOut({ redirectUrl: '/' })}>Log out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Link href="/sign-in" className="bg-primary text-white rounded-pill px-3 py-1 text-xs">
          Sign In
        </Link>
      )}
    </header>
  );
}
```

**Key decisions:**
- NO `<SignInButton mode="modal">` — we use our own pages to avoid Clerk's default modal
- Sign in button is a plain `<Link>` to our custom `/sign-in` page
- Profile shows a Shadcn DropdownMenu with Avatar trigger

### 1.6 — Create Middleware

#### `middleware.ts`

```typescript
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isProtectedRoute = createRouteMatcher(['/progress(.*)']);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect(); // Redirects to /sign-in if not authenticated
  }
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico)).*)',
    '/(api|trpc)(.*)',
  ],
};
```

**What this does:** Every request to `/progress` (or any sub-path) is intercepted BEFORE the page renders. If the user isn't logged in, they're automatically redirected to `/sign-in`.

### 1.7 — Conditionally Show "My Progress" Nav Tab

```tsx
const NAV_TABS = [
  { name: 'Home', path: '/' },
  { name: 'Problems', path: '/problems' },
  { name: "Let's Talk", path: '/lets-talk' },
  { name: 'My Progress', path: '/progress', authRequired: true },
];

const visibleTabs = NAV_TABS.filter(tab => !tab.authRequired || isSignedIn);
```

**Verify:** Sign out → "My Progress" tab disappears. Try visiting `/progress` directly → redirected to sign-in.

---

## Step 2: Turso Database Setup

### 2.1 — Create the Database

```bash
# Install Turso CLI
curl -sSfL https://get.tur.so/install.sh | bash

# Login
turso auth login

# Create database
turso db create intcp

# Get connection info
turso db show intcp --url
turso db tokens create intcp
```

### 2.2 — Add to Environment

```bash
# .env
TURSO_DATABASE_URL=libsql://intcp-yourname.turso.io
TURSO_AUTH_TOKEN=eyJhbGciOiJFZERTQSIs...
```

### 2.3 — Create `lib/db.ts`

```typescript
import { createClient } from '@libsql/client';

export const db = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN!,
});

// Auto-create tables on first use
export async function ensureTable() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS saved_problems (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      problem_slug TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, problem_slug)
    )
  `);
}

export async function ensureReviewsTable() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS problem_reviews (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      problem_id TEXT NOT NULL,
      repetition INTEGER NOT NULL DEFAULT 0,
      interval INTEGER NOT NULL DEFAULT 0,
      easiness_factor REAL NOT NULL DEFAULT 2.5,
      next_review_date TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, problem_id)
    )
  `);
}
```

**Why `ensureTable()`?** It runs `CREATE TABLE IF NOT EXISTS` before every query. The table auto-creates on first use — no manual migration step needed.

---

## Step 3: Server Actions & SM-2

### 3.1 — Build `actions/bookmarks.ts`

```typescript
"use server";
import { auth } from '@clerk/nextjs/server';
import { db, ensureTable } from '@/lib/db';

export interface BookmarkResult {
  success: boolean;
  alreadySaved?: boolean;
  error?: string;
}

export async function saveProblem(slug: string): Promise<BookmarkResult> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Authentication required' };

  try {
    await ensureTable();
    await db.execute({
      sql: 'INSERT INTO saved_problems (id, user_id, problem_slug) VALUES (?, ?, ?)',
      args: [crypto.randomUUID(), userId, slug],
    });
    return { success: true };
  } catch (error: any) {
    if (error.message?.includes('UNIQUE constraint failed')) {
      return { success: true, alreadySaved: true };
    }
    return { success: false, error: 'Failed to save' };
  }
}

export async function getSavedProblems(): Promise<string[]> {
  const { userId } = await auth();
  if (!userId) return [];
  
  await ensureTable();
  const result = await db.execute({
    sql: 'SELECT problem_slug FROM saved_problems WHERE user_id = ? ORDER BY created_at DESC',
    args: [userId],
  });
  return result.rows.map((row: any) => row.problem_slug);
}

export async function isBookmarked(slug: string): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;
  
  await ensureTable();
  const result = await db.execute({
    sql: 'SELECT id FROM saved_problems WHERE user_id = ? AND problem_slug = ? LIMIT 1',
    args: [userId, slug],
  });
  return result.rows.length > 0;
}
```

### 3.2 — Build `actions/spaced-repetition.ts`

```typescript
"use server";
import { auth } from '@clerk/nextjs/server';
import { db, ensureReviewsTable } from '@/lib/db';

// SM-2 Algorithm
function calculateSM2(score: number, prevRep: number, prevInt: number, prevEF: number) {
  let ef = prevEF + (0.1 - (5 - score) * (0.08 + (5 - score) * 0.02));
  if (ef < 1.3) ef = 1.3;

  let repetition: number;
  let interval: number;

  if (score >= 3) {
    if (prevRep === 0) interval = 1;
    else if (prevRep === 1) interval = 6;
    else interval = Math.round(prevInt * ef);
    repetition = prevRep + 1;
  } else {
    repetition = 0;
    interval = 1;
  }

  return { repetition, interval, easinessFactor: ef };
}

export async function logReview(problemId: string, score: number) {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Auth required' };

  await ensureReviewsTable();

  // Fetch existing record
  const existing = await db.execute({
    sql: 'SELECT repetition, interval, easiness_factor FROM problem_reviews WHERE user_id = ? AND problem_id = ?',
    args: [userId, problemId],
  });

  const prev = existing.rows[0] as any;
  const { repetition, interval, easinessFactor } = calculateSM2(
    score,
    prev?.repetition ?? 0,
    prev?.interval ?? 0,
    prev?.easiness_factor ?? 2.5,
  );

  const nextReview = new Date(Date.now() + interval * 86400000).toISOString();

  // Upsert
  await db.execute({
    sql: `INSERT INTO problem_reviews (id, user_id, problem_id, repetition, interval, easiness_factor, next_review_date, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id, problem_id)
          DO UPDATE SET repetition=?, interval=?, easiness_factor=?, next_review_date=?, updated_at=?`,
    args: [crypto.randomUUID(), userId, problemId, repetition, interval, easinessFactor, nextReview, new Date().toISOString(),
           repetition, interval, easinessFactor, nextReview, new Date().toISOString()],
  });

  return { success: true, interval, repetition, easinessFactor };
}
```

### 3.3 — Build `components/SaveToggle.tsx` (Client Component)

```tsx
'use client';
import { useState, useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { Toggle } from '@/components/ui/toggle';
import { saveProblem, isBookmarked } from '@/actions/bookmarks';
import { useToast } from '@/components/ToastProvider';

export default function SaveToggle({ problemSlug }: { problemSlug: string }) {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();
  const { showToast } = useToast();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      isBookmarked(problemSlug).then(setSaved);
    }
  }, [isLoaded, isSignedIn, problemSlug]);

  async function handleToggle() {
    if (!isSignedIn) { router.push('/sign-in'); return; }
    
    setSaved(true); // Optimistic
    const result = await saveProblem(problemSlug);
    if (!result.success) { setSaved(false); showToast(result.error!, 'warning'); }
    else { showToast('Saved!', 'success'); }
  }

  return (
    <Toggle pressed={saved} onPressedChange={handleToggle}>
      <BookmarkIcon filled={saved} />
    </Toggle>
  );
}
```

### 3.4 — Build `components/SpacedRepTracker.tsx`

- 6 buttons (0-5): Blackout → Easy
- Calls `logReview(problemId, score)` on click
- Uses `useTransition` for non-blocking async
- Shows interval ("Next in 14d") and E-Factor in `font-fragment`
- Auth guard: redirects if not signed in

### 3.5 — Build the Toast Notification System

#### `components/ToastProvider.tsx` (Client Component)

```tsx
'use client';
import { createContext, useContext, useState, useCallback } from 'react';

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  
  const showToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = crypto.randomUUID();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, toasts }}>
      {children}
      <ToastRenderer />
    </ToastContext.Provider>
  );
}
```

Add `<ToastProvider>` to `app/layout.tsx` wrapping the page content.

### 3.6 — Build the My Progress Page

#### `app/progress/page.tsx` (Server Component)

```tsx
import { currentUser } from '@clerk/nextjs/server';
import { getSavedProblems } from '@/actions/bookmarks';
import { getProblemBySlug } from '@/lib/problems';

export default async function ProgressPage() {
  const user = await currentUser();
  const savedSlugs = await getSavedProblems();
  const savedProblems = savedSlugs.map(s => getProblemBySlug(s)).filter(Boolean);

  return (
    <main>
      <h1>Welcome back, {user?.firstName}.</h1>
      {/* Review Queue component */}
      {/* Saved problems grid */}
    </main>
  );
}
```

---

## Checkpoint ✓

Before moving to Phase 5 (Community Features), verify ALL of the following:

- [ ] Can sign up at `/sign-up`
- [ ] Can sign in at `/sign-in`
- [ ] Navigation shows avatar + dropdown when signed in
- [ ] Navigation shows "Sign In" link when signed out
- [ ] "My Progress" tab only visible when signed in
- [ ] Visiting `/progress` while signed out → redirects to `/sign-in`
- [ ] Clicking bookmark toggle on problem page → saves to Turso
- [ ] Bookmark icon shows filled state for saved problems
- [ ] Clicking bookmark when NOT signed in → redirects to `/sign-in`
- [ ] `/progress` page shows saved problems from database
- [ ] Spaced Repetition tracker (0-5 buttons) logs to database
- [ ] SM-2 calculates correct intervals (score 5 → 1d, then 6d, then 6×2.5=15d)
- [ ] Toast notifications appear on save/error
- [ ] Signing out clears the auth state immediately
- [ ] No database credentials visible in browser (check Network tab)
- [ ] Turso has data (verify: `turso db shell intcp "SELECT * FROM saved_problems"`)

**Only proceed to Phase 5 when every box is checked.**
