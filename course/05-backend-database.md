# 5. Backend & Database Logic

This file explains how our app talks to the database, how authentication works, and how data flows from the user's click to a stored record and back.

---

## The Architecture — Who Does What

```
BROWSER (Client)                    SERVER (Node.js)              DATABASE (Turso)
═══════════════                     ════════════════              ════════════════

User clicks "Save"                  Receives the request          Stores the data
React state updates                 Verifies the user (Clerk)     Returns results
Shows toast notification            Runs SQL query                Permanent storage
                                    Sends response back
```

**Key insight:** The browser NEVER talks to the database directly. It always goes through the server. This is for security — you can't expose database credentials to the browser.

---

## Turso — Our Database

Turso is a cloud SQLite database. Think of it as a spreadsheet in the sky.

### Connection (`lib/db.ts`)

```typescript
import { createClient } from "@libsql/client";

export const db = createClient({
  url: process.env.TURSO_DATABASE_URL!,    // Where the database lives
  authToken: process.env.TURSO_AUTH_TOKEN!, // Password to access it
});
```

**What `process.env` means:** These are secret values stored in the `.env` file. They NEVER get sent to the browser. Only server code can read them.

### How We Talk to the Database

```typescript
// INSERT — Add a new record
await db.execute({
  sql: "INSERT INTO saved_problems (id, user_id, problem_slug) VALUES (?, ?, ?)",
  args: [id, userId, slug],
});

// SELECT — Read records
const result = await db.execute({
  sql: "SELECT problem_slug FROM saved_problems WHERE user_id = ?",
  args: [userId],
});

// The result looks like:
// result.rows = [
//   { problem_slug: "target-pair-match" },
//   { problem_slug: "valid-palindrome" },
// ]
```

### The `?` Placeholders (Parameterized Queries)

```typescript
// ✅ SAFE — uses ? placeholders
sql: "SELECT * FROM users WHERE id = ?",
args: [userId]

// ❌ DANGEROUS — SQL injection vulnerability!
sql: `SELECT * FROM users WHERE id = '${userId}'`
```

The `?` marks get replaced by the `args` values safely. This prevents hackers from injecting malicious SQL.

---

## Our Database Tables

### `saved_problems` — Bookmarked Problems

```sql
CREATE TABLE saved_problems (
  id TEXT PRIMARY KEY,           -- Unique ID (UUID)
  user_id TEXT NOT NULL,         -- Clerk user ID (who saved it)
  problem_slug TEXT NOT NULL,    -- Which problem (e.g., "target-pair-match")
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, problem_slug) -- Can't save the same problem twice
);
```

### `problem_reviews` — Spaced Repetition Data

```sql
CREATE TABLE problem_reviews (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  problem_id TEXT NOT NULL,
  repetition INTEGER DEFAULT 0,       -- How many times reviewed
  interval INTEGER DEFAULT 0,         -- Days until next review
  easiness_factor REAL DEFAULT 2.5,   -- SM-2 difficulty multiplier
  next_review_date TEXT NOT NULL,      -- When to review next
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, problem_id)
);
```

---

## Server Actions — The Bridge Between Client and Server

### What They Are

Server Actions are functions that run on the server but can be called from the browser like normal functions.

```typescript
// actions/bookmarks.ts
"use server";  // ← This line makes ALL functions in this file run on the server

export async function saveProblem(slug: string) {
  // This code executes on the SERVER
  // It has access to database, secrets, etc.
}
```

### How the Browser Calls Them

```tsx
// components/SaveToggle.tsx (Client Component)
"use client";
import { saveProblem } from "@/actions/bookmarks";

function SaveButton({ slug }) {
  async function handleClick() {
    const result = await saveProblem(slug);
    //              ^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    // This looks like a normal function call, but under the hood:
    // 1. Next.js serializes the arguments
    // 2. Sends a POST request to a special server endpoint
    // 3. The server runs saveProblem()
    // 4. The result is sent back to the browser
    // 5. The await resolves with the response
  }

  return <button onClick={handleClick}>Save</button>;
}
```

---

## Authentication — Clerk

Clerk handles all the complex auth logic (passwords, sessions, tokens, OAuth).

### Client-Side (in the browser)

```tsx
"use client";
import { useUser } from "@clerk/nextjs";

function ProfileButton() {
  const { isSignedIn, isLoaded, user } = useUser();
  
  // isLoaded: false while Clerk is still checking (loading state)
  // isSignedIn: true/false — is the user logged in?
  // user: the full user object (name, email, avatar, etc.)
  
  if (!isLoaded) return <Spinner />;
  if (!isSignedIn) return <Link href="/sign-in">Login</Link>;
  return <span>Hello, {user.firstName}!</span>;
}
```

### Server-Side (in Server Actions / Server Components)

```typescript
"use server";
import { auth } from "@clerk/nextjs/server";

export async function saveProblem(slug: string) {
  const { userId } = await auth();
  
  // userId is null if not logged in
  // userId is "user_2xK9abc..." if logged in
  
  if (!userId) {
    return { success: false, error: "Not authenticated" };
  }
  
  // Safe to proceed — we know who this person is
  await db.execute({
    sql: "INSERT INTO saved_problems (id, user_id, problem_slug) VALUES (?, ?, ?)",
    args: [crypto.randomUUID(), userId, slug],
  });
  
  return { success: true };
}
```

### The Double-Check Pattern

```
LAYER 1 (Client): if (!isSignedIn) → redirect to /sign-in
   ↓
LAYER 2 (Server): if (!userId) → return error
   ↓
LAYER 3 (Database): UNIQUE constraint prevents duplicates
```

We check at every layer because a malicious user could bypass the client-side check.

---

## Complete Data Flow — "Save a Problem"

Here's the entire journey when a logged-in user clicks the bookmark icon:

```
1. 🖱️ USER CLICKS BOOKMARK
   ↓
2. 🧩 REACT STATE: setLoading(true) — button shows spinner
   ↓
3. 📡 SERVER ACTION CALL: await saveProblem("target-pair-match")
   (Next.js sends POST request to server)
   ↓
4. 🔐 SERVER: auth() — Clerk verifies the session cookie
   Returns: { userId: "user_2xK9abc..." }
   ↓
5. 🗄️ DATABASE: INSERT INTO saved_problems VALUES (...)
   Turso stores the record
   ↓
6. ✅ SERVER RETURNS: { success: true }
   ↓
7. 🎨 REACT STATE: setSaved(true) — icon fills with color
   ↓
8. 🍞 TOAST: showToast("Saved to your collection!", "success")
   ↓
9. ⏱️ TOAST AUTO-DISMISS: setTimeout removes it after 4 seconds
```

---

## The SM-2 Spaced Repetition Algorithm

When a user rates their confidence (0-5), we calculate when they should review next:

```typescript
function calculateSM2(score, prevRepetition, prevInterval, prevEF) {
  let interval, repetition, easinessFactor;

  // Update the difficulty multiplier
  easinessFactor = prevEF + (0.1 - (5 - score) * (0.08 + (5 - score) * 0.02));
  if (easinessFactor < 1.3) easinessFactor = 1.3;  // Never below 1.3

  if (score >= 3) {
    // CORRECT answer — extend the interval
    if (prevRepetition === 0) interval = 1;        // First time: review tomorrow
    else if (prevRepetition === 1) interval = 6;   // Second time: review in 6 days
    else interval = Math.round(prevInterval * easinessFactor);  // After that: multiply
    repetition = prevRepetition + 1;
  } else {
    // WRONG answer — start over
    repetition = 0;
    interval = 1;  // Review tomorrow
  }

  return { repetition, interval, easinessFactor };
}
```

**Example:**
- Score 5 (Easy), first review → interval = 1 day
- Score 4 (Good), second review → interval = 6 days
- Score 4 (Good), third review → interval = 6 × 2.5 = 15 days
- Score 2 (Hard) → RESET: interval = 1 day (start over)

---

## Environment Variables (`.env`)

These are secrets that should NEVER be in your code or on GitHub:

```bash
# .env (this file is in .gitignore)

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...  # Safe for browser (NEXT_PUBLIC_ prefix)
CLERK_SECRET_KEY=sk_test_...                    # Server only (no NEXT_PUBLIC_ prefix)

# Database
TURSO_DATABASE_URL=libsql://your-db.turso.io   # Server only
TURSO_AUTH_TOKEN=eyJhbGci...                    # Server only
```

**The rule:**
- `NEXT_PUBLIC_*` → visible to the browser (only for non-sensitive data)
- Everything else → server-only (never exposed to the browser)

---

## Error Handling Patterns

### Pattern 1: Try/Catch with Typed Returns

```typescript
export async function saveProblem(slug: string): Promise<BookmarkResult> {
  try {
    await db.execute({ ... });
    return { success: true };
  } catch (error: any) {
    if (error.message?.includes("UNIQUE constraint")) {
      return { success: true, alreadySaved: true };  // Not really an error
    }
    return { success: false, error: "Failed to save" };  // Real error
  }
}
```

### Pattern 2: Optimistic UI with Rollback

```tsx
function handleSave() {
  const previousState = saved;
  setSaved(true);  // Immediately show success (optimistic)

  try {
    const result = await saveProblem(slug);
    if (!result.success) {
      setSaved(previousState);  // Roll back if server failed
      showToast("Failed", "warning");
    }
  } catch {
    setSaved(previousState);  // Roll back on network error
  }
}
```

### Pattern 3: Loading States

```tsx
const [loading, setLoading] = useState(false);

async function handleClick() {
  if (loading) return;  // Prevent double-clicks
  setLoading(true);
  
  try {
    await doSomething();
  } finally {
    setLoading(false);  // ALWAYS reset, even if error
  }
}

<button disabled={loading}>
  {loading ? "Saving..." : "Save"}
</button>
```

---

## Middleware — The Request Gatekeeper

```typescript
// middleware.ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher([
  "/progress(.*)",
  "/account(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
    // If user is NOT logged in:
    //   → Automatically redirects to /sign-in
    //   → The page code NEVER runs
    // If user IS logged in:
    //   → Request passes through to the page
  }
});
```

**This runs BEFORE the page renders.** Unauthorized users never even see the page HTML.

---

## Summary: Data Flow in intCP

```
┌─────────────────────────────────────────────────────────────┐
│                        BROWSER                               │
│                                                             │
│  React Components → useState → onClick handlers             │
│       ↕ (Server Actions)                                    │
├─────────────────────────────────────────────────────────────┤
│                        SERVER                                │
│                                                             │
│  Middleware (auth check) → Server Actions → Database queries │
│       ↕ (HTTP connection)                                   │
├─────────────────────────────────────────────────────────────┤
│                       DATABASE                               │
│                                                             │
│  Turso (SQLite) — saved_problems, problem_reviews tables    │
└─────────────────────────────────────────────────────────────┘
```

Every piece has a clear job:
- **Browser:** Shows the UI and handles immediate interactions
- **Server:** Verifies identity and handles data logic
- **Database:** Permanently stores data

No layer can be bypassed. This is called **defense in depth**.
