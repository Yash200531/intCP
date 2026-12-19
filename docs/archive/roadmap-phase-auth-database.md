# Phase 3: Authentication & Persistence

> Goal: Users can sign up, sign in, save problems to their collection, and see their saved problems on a protected "My Progress" page. Data persists in Turso.

---

## Step 3.1 — Set Up Clerk

### Install and Configure

The `@clerk/nextjs` package should already be installed from Phase 1.

### Create `.env` file

```bash
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_YOUR_KEY
CLERK_SECRET_KEY=sk_test_YOUR_KEY
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```

### Wrap layout in ClerkProvider

```tsx
// app/layout.tsx
import { ClerkProvider } from '@clerk/nextjs';

<body>
  <ClerkProvider>
    {/* ... navigation, main, footer ... */}
  </ClerkProvider>
</body>
```

---

## Step 3.2 — Create Auth Pages

### `app/sign-in/[[...sign-in]]/page.tsx`

```tsx
'use client';
import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" />
    </div>
  );
}
```

### `app/sign-up/[[...sign-up]]/page.tsx`

Same pattern with `<SignUp>` component.

**Why `[[...sign-in]]`?** Clerk needs to handle sub-routes internally (MFA, OAuth callbacks, etc.). The optional catch-all pattern lets one file handle all of them.

---

## Step 3.3 — Create Middleware

### `middleware.ts`

```typescript
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isProtectedRoute = createRouteMatcher(['/progress(.*)']);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect(); // Redirects to /sign-in if not logged in
  }
});
```

---

## Step 3.4 — Update Navigation for Auth

- Use `useUser()` to check if signed in
- Show avatar + dropdown when signed in (using Shadcn DropdownMenu + Avatar)
- Show "Sign In" link when not signed in
- Conditionally show "My Progress" tab only when authenticated

---

## Step 3.5 — Set Up Turso Database

### Create database

```bash
turso db create intcp
turso db show intcp --url       # Get the URL
turso db tokens create intcp    # Get the auth token
```

### Add to `.env`

```bash
TURSO_DATABASE_URL=libsql://intcp-yourname.turso.io
TURSO_AUTH_TOKEN=eyJhbGci...
```

### Create `lib/db.ts`

```typescript
import { createClient } from '@libsql/client';

export const db = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN!,
});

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
```

---

## Step 3.6 — Build the Save System (Server Actions)

### `actions/bookmarks.ts`

```typescript
"use server";
import { auth } from '@clerk/nextjs/server';
import { db, ensureTable } from '@/lib/db';

export async function saveProblem(slug: string) {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Auth required' };
  
  await ensureTable();
  await db.execute({
    sql: 'INSERT INTO saved_problems (id, user_id, problem_slug) VALUES (?, ?, ?)',
    args: [crypto.randomUUID(), userId, slug],
  });
  return { success: true };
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
```

---

## Step 3.7 — Build the SaveToggle Component

### `components/SaveToggle.tsx` (Client Component)

- Uses Shadcn `<Toggle>` with a bookmark icon
- Checks auth state with `useUser()`
- If not signed in → redirect to `/sign-in`
- If signed in → calls `saveProblem()` server action
- Optimistic UI: icon fills immediately, rolls back on failure
- Shows toast on success/error

---

## Step 3.8 — Build the My Progress Page

### `app/progress/page.tsx` (Server Component)

- Uses `currentUser()` for personalized greeting
- Calls `getSavedProblems()` to fetch saved slugs
- Maps slugs to full problem data via `getProblemBySlug()`
- Renders a grid of saved problem cards
- Shows empty state with CTA if nothing is saved

---

## Checkpoint ✓

Before moving to Phase 4, verify:

- [ ] Can sign up with email/password at `/sign-up`
- [ ] Can sign in at `/sign-in`
- [ ] Navigation shows avatar + dropdown when logged in
- [ ] Navigation shows "Sign In" link when logged out
- [ ] Clicking bookmark on problem page saves to database
- [ ] `/progress` shows saved problems
- [ ] Visiting `/progress` while logged out redirects to `/sign-in`
- [ ] Signing out redirects to homepage
- [ ] Turso database has records (check via `turso db shell intcp`)
