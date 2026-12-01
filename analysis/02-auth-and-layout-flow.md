# 02 — Auth & Layout Flow

> How Clerk authentication, middleware protection, and the layout hierarchy work together in intCP.

---

## Layout Hierarchy Diagram

```
<html lang="en" className="inter jetbrainsMono h-full antialiased">
│
├── <head>
│     └── Material Symbols font (Google CDN stylesheet)
│
└── <body className="inter min-h-full flex flex-col">
      │
      └── <ClerkProvider>                    ← Auth context for ALL children
            │
            └── <ToastProvider>              ← Toast notification context
                  │
                  ├── <Navigation />         ← Sticky top nav (Client Component)
                  │     • Reads useUser() for auth state
                  │     • Shows/hides "Saved" link
                  │     • Toggles Login button / UserButton
                  │
                  ├── <PageTransition />     ← Route transition overlay (Client)
                  │     • Listens to Next.js router events
                  │     • Shows loading bar on navigation
                  │
                  ├── <main className="flex-1">
                  │     └── {children}       ← Page content renders here
                  │           • Home page (app/page.tsx)
                  │           • Problems list (app/problems/page.tsx)
                  │           • Problem detail (app/problems/[slug]/page.tsx)
                  │           • Saved (app/saved/page.tsx)
                  │           • Sign-in / Sign-up
                  │           • About / COM TALKS
                  │
                  ├── <Footer />             ← Footer (Server Component)
                  │
                  └── <Toast />              ← Toast renderer (Client Component)
                        • Positioned fixed bottom-right
                        • Reads from ToastProvider context
```

---

## How Middleware Intercepts Requests

```
┌────────────────────────────────────────────────────────────────────┐
│                    EVERY INCOMING REQUEST                            │
│                                                                    │
│   Browser hits: https://intcp.vercel.app/saved                     │
└────────────────────────┬───────────────────────────────────────────┘
                         │
                         ▼
┌────────────────────────────────────────────────────────────────────┐
│                      MATCHER CHECK                                   │
│                                                                    │
│   config.matcher filters OUT:                                       │
│     • _next/ (framework files)                                     │
│     • Static files (.css, .js, .jpg, .svg, etc.)                   │
│     • api/ and trpc/ routes are INCLUDED                           │
│                                                                    │
│   ✓ /saved matches → middleware runs                               │
│   ✗ /_next/static/chunk.js → skipped (not a page)                  │
└────────────────────────┬───────────────────────────────────────────┘
                         │
                         ▼
┌────────────────────────────────────────────────────────────────────┐
│                   clerkMiddleware() RUNS                             │
│                                                                    │
│   1. Clerk attaches auth info to the request                       │
│   2. Check: isProtectedRoute(req)?                                 │
│      • createRouteMatcher(['/saved(.*)']) tests the URL            │
│      • /saved → YES, it's protected                                │
│                                                                    │
│   3. If protected:                                                  │
│      await auth.protect()                                          │
│        • Checks for valid Clerk session (JWT cookie)               │
│        • If NO session → automatic redirect to /sign-in            │
│        • If valid session → continue to page                       │
│                                                                    │
│   4. If NOT protected (e.g., /problems):                           │
│      • Pass through — Clerk still attaches auth info               │
│      • Page can optionally read auth state                         │
└────────────────────────┬───────────────────────────────────────────┘
                         │
                         ▼
                  Page renders normally
```

### The Middleware Code (Explained)

```typescript
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

// Define which routes require authentication
const isProtectedRoute = createRouteMatcher(['/saved(.*)']);
//                                            ^^^^^^^^
//                                            Regex: /saved and anything after

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();  // ← Redirects to sign-in if not authenticated
  }
  // All other routes: middleware still runs but doesn't block
});

export const config = {
  matcher: [
    // Match all routes EXCEPT static files and Next.js internals
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|...)).*)',
    '/(api|trpc)(.*)',
  ],
};
```

---

## How Navigation.tsx Reads Auth State

```
┌──────────────────────────────────────────────────────────┐
│              Navigation.tsx (Client Component)             │
│                                                          │
│  const { isSignedIn } = useUser();                       │
│           │                                              │
│           ▼                                              │
│  ┌─────────────────────────────────────────────┐         │
│  │  isSignedIn === true                        │         │
│  │    → Show "Saved" nav link                   │         │
│  │    → Show <UserButton /> (avatar dropdown)   │         │
│  └─────────────────────────────────────────────┘         │
│                                                          │
│  ┌─────────────────────────────────────────────┐         │
│  │  isSignedIn === false                       │         │
│  │    → Hide "Saved" nav link                   │         │
│  │    → Show <SignInButton mode="modal">        │         │
│  │        └── "Login" button                    │         │
│  └─────────────────────────────────────────────┘         │
└──────────────────────────────────────────────────────────┘
```

### Conditional Link Filtering

```typescript
const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/problems', label: 'Problems' },
  { href: '/com-talks', label: 'COM TALKS' },
  { href: '/saved', label: 'Saved', authRequired: true },  // ← Hidden when logged out
];

// Filter: only show links where authRequired is false OR user is signed in
const visibleLinks = NAV_LINKS.filter(
  (link) => !link.authRequired || isSignedIn
);
```

### Active Link Detection

```typescript
function isActive(href: string): boolean {
  if (href === '/') return pathname === '/';       // Exact match for home
  return pathname.startsWith(href);                // Prefix match for others
}
// /problems/two-sum → "Problems" link is active
// /saved → "Saved" link is active
```

---

## The `[[...sign-in]]` Catch-All Route Pattern

```
app/sign-in/[[...sign-in]]/page.tsx
              ^^^^^^^^^^^^^
              This is a Next.js "optional catch-all" segment
```

### How It Works

```
┌─────────────────────────────────────────────────────────────────────┐
│  Next.js Route Segment Patterns:                                     │
│                                                                     │
│  [slug]          → Dynamic segment    → /problems/two-sum           │
│  [...slug]       → Catch-all          → /path/a/b/c (required)      │
│  [[...slug]]     → OPTIONAL catch-all → /path OR /path/a/b/c       │
└─────────────────────────────────────────────────────────────────────┘
```

### Why Clerk Needs This

Clerk's sign-in component handles multiple sub-routes internally:

```
/sign-in                       → Main sign-in page
/sign-in/factor-one            → MFA first factor
/sign-in/factor-two            → MFA second factor
/sign-in/sso-callback          → OAuth callback from Google/GitHub
/sign-in/reset-password        → Password reset flow
/sign-in/verify                → Email verification
```

The `[[...sign-in]]` pattern means:
- ✅ `/sign-in` → renders the page (empty array)
- ✅ `/sign-in/factor-one` → renders the page (params = ['factor-one'])
- ✅ `/sign-in/sso-callback` → renders the page (params = ['sso-callback'])
- ✅ Any sub-path Clerk needs → all handled by ONE page file

**Without the optional catch-all**, you'd need separate files for each Clerk sub-route. The `[[...]]` syntax lets Clerk's `<SignIn />` component handle its own internal routing.

### The Page Component (Minimal)

```tsx
// app/sign-in/[[...sign-in]]/page.tsx
import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <SignIn />  {/* Clerk handles all sub-routes internally */}
    </div>
  );
}
```

---

## Material Symbols Font Loading

```
┌─────────────────────────────────────────────────────────────────────┐
│                     app/layout.tsx <head>                             │
│                                                                     │
│   <link                                                              │
│     rel="stylesheet"                                                 │
│     href="https://fonts.googleapis.com/css2?family=                  │
│       Material+Symbols+Outlined:                                     │
│       opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"            │
│   />                                                                 │
│                                                                     │
│   This loads Google's Material Symbols icon font.                    │
│   Used throughout the app for icons like:                            │
│     • emoji_objects (lightbulb) → "Explore" button                   │
│     • groups → "Community" button                                    │
│     • chevron_right → Breadcrumb separators                          │
│     • open_in_new → External links                                   │
│     • bookmark → Save action                                         │
└─────────────────────────────────────────────────────────────────────┘
```

### How Icons Are Used in Components

```tsx
{/* In any component: */}
<span className="material-symbols-outlined text-lg">emoji_objects</span>
//     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^              ^^^^^^^^^^^^
//     CSS class from globals.css                    Icon name from Google
```

The CSS class `.material-symbols-outlined` is defined in `globals.css` to configure the font rendering:
```css
.material-symbols-outlined {
  font-family: 'Material Symbols Outlined';
  font-weight: normal;
  font-size: 24px;
  line-height: 1;
  display: inline-block;
  -webkit-font-smoothing: antialiased;
}
```

---

## Next.js Font Optimization (Inter + JetBrains Mono)

```typescript
// app/layout.tsx
const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',    // CSS variable name
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-mono',   // CSS variable name
  display: 'swap',
});
```

**How it connects:**
```
next/font/google           →  Generates --font-sans, --font-mono CSS vars
    ↓
<html className="...">     →  Attaches CSS vars to the document
    ↓
globals.css :root          →  Fallback values reference the same vars
    ↓
tailwind.config.ts         →  fontFamily.sans = 'var(--font-sans)'
    ↓
Components                 →  Use `font-sans` or `font-mono` Tailwind classes
```

---

## Complete Auth Flow Summary

```
┌─────────────────────────────────────────────────────────────────┐
│                     USER IS NOT LOGGED IN                         │
│                                                                 │
│  1. Visits /problems → middleware passes through                │
│  2. Navigation shows: Home | Problems | COM TALKS | [Login]     │
│  3. Clicks "Login" → Clerk modal opens (SignInButton mode="modal")│
│  4. Signs in via email/OAuth → Clerk sets session cookie        │
│  5. Navigation re-renders: Home | Problems | COM TALKS | Saved  │
│  6. "Login" button replaced by UserButton (avatar)              │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                     USER VISITS /saved                            │
│                                                                 │
│  Case A: Logged in                                              │
│    1. Middleware → auth.protect() → session valid → pass through│
│    2. SavedPage → getSavedProblems() → auth() reads userId      │
│    3. Query Turso for saved slugs → render problem cards        │
│                                                                 │
│  Case B: NOT logged in                                          │
│    1. Middleware → auth.protect() → no session → REDIRECT       │
│    2. User lands on /sign-in page                               │
│    3. After sign-in → redirected back to /saved                 │
└─────────────────────────────────────────────────────────────────┘
```
