# 5. Database (Turso) & Auth (Clerk) Syntax

This is how our frontend talks to our backend to store permanent data (like Spaced Repetition scores).

## The Anatomy of a Server Action + Database Call

Here is a function that saves a user's problem review to Turso.

```typescript
1. "use server";
2. import { auth } from "@clerk/nextjs/server";
3. import { db } from "@/lib/db";
4. 
5. export async function logReview(problemSlug: string, score: number) {
6.   const { userId } = await auth();
7.   
8.   if (!userId) {
9.     throw new Error("Unauthorized");
10.  }
11.  
12.  await db.execute({
13.    sql: "INSERT INTO problem_reviews (user_id, problem_slug, score) VALUES (?, ?, ?)",
14.    args: [userId, problemSlug, score]
15.  });
16.  
17.  return { success: true };
18. }
```

### Line-by-Line Translation:

* **Line 1 (`"use server";`):** CRITICAL. This tells Next.js this code MUST run securely on your backend. It guarantees API keys and database passwords are never sent to the user's browser.

* **Line 2 (`import { auth }...`):** Grabs Clerk's server-side authentication checker.

* **Line 3 (`import { db }...`):** Grabs our established connection to the Turso (SQLite) database.

* **Line 5 (`export async function...`):** `async` is required because talking to a database takes time (milliseconds). JavaScript must "pause" and await the response.

* **Line 6 (`const { userId } = await auth();`):** Asks Clerk, "Who is making this request?" If they aren't logged in, `userId` will be null.

* **Lines 8-10 (`if (!userId)...`):** The Bouncer. If they aren't logged in, crash the function immediately so they can't mess with the database.

* **Line 12 (`await db.execute...`):** Sends the command to Turso.

* **Line 13 (`sql: "INSERT INTO..."`):** Standard SQL. The `?` marks are placeholders. We use placeholders to prevent "SQL Injection" (hackers typing database commands into text inputs).

* **Line 14 (`args: [...]`):** These values safely replace the `?` marks in the SQL string in exact order.

* **Line 17 (`return...`):** Sends a success message back to the Client Component that clicked the button.

---

## The Database Connection (`lib/db.ts`)

```typescript
1. import { createClient } from "@libsql/client";
2. 
3. export const db = createClient({
4.   url: process.env.TURSO_DATABASE_URL!,
5.   authToken: process.env.TURSO_AUTH_TOKEN!,
6. });
```

### Translation:

* **Line 1:** Imports the Turso client library.
* **Line 3 (`export const db`):** Creates ONE shared database connection that every server action can reuse.
* **Line 4 (`process.env.TURSO_DATABASE_URL!`):** Reads the database URL from our `.env` file. The `!` tells TypeScript "I promise this value exists, don't warn me."
* **Line 5:** Same for the auth token — like a password to access the database.

**Why `process.env`?** These values live in a `.env` file that is NEVER committed to GitHub. Only your server can read them. If a hacker inspects your frontend JavaScript, they will never find these secrets.

---

## SQL Basics — The Language Databases Speak

SQL (Structured Query Language) is how you communicate with a database. Think of it as very literal English commands.

### CREATE TABLE — Define the Structure

```sql
CREATE TABLE IF NOT EXISTS saved_problems (
  id TEXT PRIMARY KEY,            -- Unique identifier
  user_id TEXT NOT NULL,          -- Who saved it (from Clerk)
  problem_slug TEXT NOT NULL,     -- What they saved
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,  -- When they saved it
  UNIQUE(user_id, problem_slug)   -- Can't save the same problem twice
);
```

**Analogy:** This is like creating a new spreadsheet and naming the columns.

### INSERT — Add a New Row

```sql
INSERT INTO saved_problems (id, user_id, problem_slug)
VALUES ('uuid-123', 'user_abc', 'target-pair-match');
```

**Analogy:** Adding a new row to the spreadsheet.

### SELECT — Read Rows

```sql
-- Get all saved problems for a user, newest first
SELECT problem_slug FROM saved_problems
WHERE user_id = 'user_abc'
ORDER BY created_at DESC;
```

**Analogy:** Filtering the spreadsheet to only show rows where "user_id" matches, then sorting by date.

### UPSERT — Insert or Update

```sql
INSERT INTO problem_reviews (id, user_id, problem_id, interval)
VALUES ('uuid-456', 'user_abc', 'target-pair-match', 6)
ON CONFLICT(user_id, problem_id)
DO UPDATE SET interval = 6;
```

**Analogy:** "Add this row. But if a row with this user + problem already exists, just UPDATE the existing one instead of creating a duplicate."

---

## Clerk Authentication — The Full Picture

### What Clerk Does For Us

```
WITHOUT Clerk (you'd have to build):
- Password hashing & storage
- Session management (cookies, tokens)
- Email verification
- "Forgot password" flow
- OAuth (Google, GitHub login)
- Rate limiting (prevent brute force)
- CSRF protection

WITH Clerk:
- Import one function. Done.
```

### Client-Side: Reading Auth State

```tsx
"use client";
import { useUser } from "@clerk/nextjs";

function Header() {
  const { isLoaded, isSignedIn, user } = useUser();
  
  // isLoaded = false → Clerk is still checking (show spinner)
  // isSignedIn = false → Not logged in (show login button)
  // isSignedIn = true → Logged in (show profile)
  
  if (!isLoaded) return <div className="animate-pulse h-8 w-8 rounded-full bg-gray-200" />;
  
  if (!isSignedIn) return <Link href="/sign-in">Sign In</Link>;
  
  return (
    <div>
      <img src={user.imageUrl} alt={user.fullName} />
      <span>{user.firstName}</span>
    </div>
  );
}
```

### Server-Side: Verifying Identity

```typescript
"use server";
import { auth } from "@clerk/nextjs/server";

export async function getMyData() {
  const { userId } = await auth();
  
  // userId is VERIFIED by Clerk's servers
  // A hacker cannot fake this — it's validated cryptographically
  
  if (!userId) return [];
  
  // Safe to query database with this userId
  const result = await db.execute({
    sql: "SELECT * FROM saved_problems WHERE user_id = ?",
    args: [userId],
  });
  
  return result.rows;
}
```

### Server-Side: In Server Components (Pages)

```tsx
// app/progress/page.tsx (Server Component)
import { currentUser } from "@clerk/nextjs/server";

export default async function ProgressPage() {
  const user = await currentUser();
  
  // user.id → "user_2xK9abc..."
  // user.firstName → "Yash"
  // user.imageUrl → "https://..."
  // user.primaryEmailAddress → { emailAddress: "yash@..." }
  
  return <h1>Welcome, {user?.firstName}!</h1>;
}
```

---

## Middleware — Protecting Routes Before They Load

```typescript
// middleware.ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Define which URLs require login
const isProtectedRoute = createRouteMatcher([
  "/progress(.*)",   // /progress and any sub-paths
  "/account(.*)",    // /account and any sub-paths
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
    // If not logged in → AUTOMATICALLY redirects to /sign-in
    // The page code NEVER executes for unauthorized users
  }
});
```

**Why middleware vs checking in the page?**
- Middleware runs BEFORE the page renders — unauthorized users never see the page HTML
- It's faster (no wasted server work)
- It's centralized (one file protects all routes)

---

## Error Handling in Server Actions

### The "Never Crash Silently" Pattern

```typescript
"use server";

export interface ActionResult {
  success: boolean;
  error?: string;
  data?: any;
}

export async function saveProblem(slug: string): Promise<ActionResult> {
  const { userId } = await auth();
  
  if (!userId) {
    return { success: false, error: "Authentication required" };
    // DON'T throw — return a clean error the UI can display
  }

  try {
    await db.execute({
      sql: "INSERT INTO saved_problems (id, user_id, problem_slug) VALUES (?, ?, ?)",
      args: [crypto.randomUUID(), userId, slug],
    });
    return { success: true };
  } catch (error: any) {
    // Handle specific known errors gracefully
    if (error.message?.includes("UNIQUE constraint failed")) {
      return { success: true, alreadySaved: true };
    }
    // Log unknown errors for debugging
    console.error("[saveProblem]", error);
    return { success: false, error: "Something went wrong" };
    // NEVER expose raw database errors to users — security risk
  }
}
```

### On the Client Side

```tsx
"use client";

async function handleSave() {
  setLoading(true);
  
  try {
    const result = await saveProblem(slug);
    
    if (result.success) {
      setSaved(true);
      showToast("Saved!", "success");
    } else {
      showToast(result.error || "Failed", "warning");
    }
  } catch {
    // Network error (server unreachable, timeout, etc.)
    showToast("Network error. Try again.", "warning");
  } finally {
    setLoading(false);  // ALWAYS reset loading, even on error
  }
}
```

---

## The Complete Request Lifecycle

```
USER ACTION
    │
    ▼
┌─────────────────────────────────────┐
│ 1. CLIENT COMPONENT                  │
│    useState updates UI immediately   │
│    Calls server action               │
└──────────────┬──────────────────────┘
               │ POST /__next/action
               ▼
┌─────────────────────────────────────┐
│ 2. MIDDLEWARE                        │
│    Clerk checks: Is route protected? │
│    Is user authenticated?            │
│    If no → redirect to /sign-in     │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│ 3. SERVER ACTION                     │
│    auth() verifies the session       │
│    Validates input data              │
│    Executes database query           │
└──────────────┬──────────────────────┘
               │ SQL over HTTPS
               ▼
┌─────────────────────────────────────┐
│ 4. TURSO DATABASE                    │
│    Executes the SQL                  │
│    Returns rows or confirmation      │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│ 5. RESPONSE FLOWS BACK              │
│    Database → Server Action          │
│    Server Action → Client Component  │
│    Client updates UI (toast, state)  │
└─────────────────────────────────────┘
```

---

## Environment Variables Reference

```bash
# .env (NEVER commit this to GitHub)

# ── Clerk (Authentication) ──
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...  # Browser can see this (NEXT_PUBLIC_)
CLERK_SECRET_KEY=sk_test_...                    # Server ONLY

# ── Turso (Database) ──
TURSO_DATABASE_URL=libsql://your-db.turso.io   # Server ONLY
TURSO_AUTH_TOKEN=eyJhbGci...                    # Server ONLY

# ── Clerk Route Configuration ──
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```

### The Naming Rule

| Prefix | Visible to | Example |
|--------|-----------|---------|
| `NEXT_PUBLIC_` | Browser + Server | Clerk publishable key |
| (no prefix) | Server ONLY | Database credentials, secret keys |

**If you accidentally put a secret without `NEXT_PUBLIC_`, it stays safe on the server.**
**If you accidentally put a secret WITH `NEXT_PUBLIC_`, it gets leaked to the browser! Be careful.**

---

## Quick Reference: Common Database Operations

| I want to... | SQL Pattern |
|---|---|
| Add a record | `INSERT INTO table (col1, col2) VALUES (?, ?)` |
| Read records | `SELECT col1, col2 FROM table WHERE condition` |
| Update a record | `UPDATE table SET col1 = ? WHERE id = ?` |
| Delete a record | `DELETE FROM table WHERE id = ?` |
| Add or update | `INSERT ... ON CONFLICT DO UPDATE SET ...` |
| Count records | `SELECT COUNT(*) FROM table WHERE condition` |
| Sort results | `... ORDER BY column DESC` (newest first) |
| Limit results | `... LIMIT 10` (only first 10) |
