# Phase 1: The Shell & The Paint

> **Goal:** Establish the foundational routing, layout, and global design system. No databases or interactive logic yet.

---

## Step 1: Initialization

### 1.1 — Create the Project

```bash
npx create-next-app@latest intcp --typescript --tailwind --eslint --app --src-dir=false
cd intcp
```

### 1.2 — Clean the Boilerplate

- Open `app/page.tsx` — delete everything inside the return and replace with `<h1>intCP</h1>`
- Open `app/globals.css` — delete ALL default Vercel styles (the gradients, dark mode stuff, everything)
- Delete any default images/assets you don't need

### 1.3 — Install Core Dependencies

```bash
npm install motion class-variance-authority clsx tailwind-merge next-themes
npm install -D @types/node
```

### 1.4 — Initialize Shadcn UI

```bash
npx shadcn@latest init
```

Choose: TypeScript, CSS variables, `@/` import alias.

Then add the components we'll need:

```bash
npx shadcn@latest add button card tabs avatar dropdown-menu toggle progress
```

**Verify:** Run `npm run dev` — you should see your blank "intCP" heading at `localhost:3000`.

---

## Step 2: Global Design System (The Paint)

### 2.1 — Configure Typography

Open `app/layout.tsx` and set up fonts:

```tsx
import { Inter, Fragment_Mono } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '600', '700'],
  variable: '--font-text',
  display: 'swap',
});

const fragmentMono = Fragment_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-fragment',
  display: 'swap',
});
```

Apply to `<html>`:
```tsx
<html lang="en" className={`${inter.variable} ${fragmentMono.variable}`} suppressHydrationWarning>
```

### 2.2 — Set Up CSS Variables

Replace `app/globals.css` entirely:

```css
@import "tailwindcss";

:root {
  /* Backgrounds */
  --background: #ffffff;
  --foreground: #1d1d1f;

  /* Primary Accent (Vibrant Purple) */
  --primary: #7c3aed;
  --primary-focus: #6d28d9;

  /* Text */
  --ink: #1d1d1f;
  --ink-muted-80: #333333;
  --ink-muted-48: #7a7a7a;

  /* Surfaces */
  --canvas: #ffffff;
  --canvas-parchment: #f5f5f7;

  /* Borders */
  --hairline: #e0e0e0;

  /* On-colors */
  --on-primary: #ffffff;

  /* Fonts */
  --font-mono: var(--font-fragment), 'SF Mono', 'Menlo', monospace;
}

.dark {
  --background: #0a0a0a;
  --foreground: #fafafa;
  --primary: #7c3aed;
  --primary-focus: #8b5cf6;
  --ink: #f5f5f5;
  --ink-muted-80: #e4e4e7;
  --ink-muted-48: #a1a1aa;
  --canvas: #0a0a0a;
  --canvas-parchment: #18181b;
  --hairline: #3f3f46;
  --on-primary: #ffffff;
}

body {
  background-color: var(--background);
  color: var(--foreground);
  font-family: var(--font-text), system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  font-feature-settings: "rlig" 1, "calt" 1;
}
```

### 2.3 — Update `tailwind.config.ts`

```typescript
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: { DEFAULT: 'var(--primary)', focus: 'var(--primary-focus)' },
        ink: { DEFAULT: 'var(--ink)', 'muted-80': 'var(--ink-muted-80)', 'muted-48': 'var(--ink-muted-48)' },
        canvas: { DEFAULT: 'var(--canvas)', parchment: 'var(--canvas-parchment)' },
        hairline: 'var(--hairline)',
        'on-primary': 'var(--on-primary)',
      },
      fontFamily: {
        text: ['var(--font-text)'],
        fragment: ['var(--font-fragment)', 'var(--font-mono)'],
      },
      borderRadius: {
        pill: '9999px',
      },
    },
  },
  plugins: [],
};

export default config;
```

### 2.4 — Install and Configure Theme Toggle

Create `components/ThemeProvider.tsx`:

```tsx
'use client';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ComponentProps } from 'react';

export function ThemeProvider({ children, ...props }: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

Wrap in `app/layout.tsx`:

```tsx
<body>
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
    {/* nav, main, footer */}
  </ThemeProvider>
</body>
```

Create `components/ThemeToggle.tsx`:

```tsx
'use client';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="h-8 w-8" />;

  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="h-8 w-8 rounded-md flex items-center justify-center hover:bg-canvas-parchment transition-colors"
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  );
}
```

**Verify:** Toggle between light and dark. Purple accent should stay vibrant in both themes.

---

## Step 3: Routing Architecture

### 3.1 — Create the Folder Structure

```
app/
├── layout.tsx          ← Global shell (nav + footer)
├── page.tsx            ← Homepage
├── problems/
│   └── page.tsx        ← Problems list
├── lets-talk/
│   └── page.tsx        ← Community feed
├── progress/
│   └── page.tsx        ← My Progress (will be protected later)
└── about/
    └── page.tsx        ← About page
```

### 3.2 — Create Placeholder Pages

Each page just needs a basic export for now:

```tsx
// app/problems/page.tsx
export default function ProblemsPage() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <h1 className="text-2xl font-semibold text-ink">Problems</h1>
      <p className="text-ink-muted-48 mt-2">Coming in Phase 2.</p>
    </div>
  );
}
```

Create the same pattern for `/lets-talk`, `/progress`, and `/about`.

### 3.3 — Build the Navigation Bar

Create `components/Navigation.tsx`:

```tsx
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ThemeToggle from './ThemeToggle';

const NAV_LINKS = [
  { name: 'Home', path: '/' },
  { name: 'Problems', path: '/problems' },
  { name: "Let's Talk", path: '/lets-talk' },
  { name: 'My Progress', path: '/progress' },
];

export default function Navigation() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 h-[52px] border-b border-hairline bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
        <Link href="/" className="font-semibold text-ink text-sm">
          int<span className="text-primary">CP</span>
        </Link>
        <nav className="flex items-center gap-4">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.path}
              href={link.path}
              className={`text-xs font-medium transition-colors ${
                pathname === link.path || (link.path !== '/' && pathname.startsWith(link.path))
                  ? 'text-ink'
                  : 'text-ink-muted-48 hover:text-ink'
              }`}
            >
              {link.name}
            </Link>
          ))}
          <ThemeToggle />
          <Link href="/sign-in" className="px-3 py-1 text-xs font-medium text-white bg-primary rounded-pill hover:bg-primary-focus transition-colors">
            Sign In
          </Link>
        </nav>
      </div>
    </header>
  );
}
```

### 3.4 — Build the Footer

Create `components/Footer.tsx`:

```tsx
export default function Footer() {
  return (
    <footer className="border-t border-hairline bg-canvas-parchment py-8">
      <div className="mx-auto max-w-7xl px-6 text-center">
        <p className="text-xs text-ink-muted-48">
          &copy; {new Date().getFullYear()} intCP. Built with curiosity.
        </p>
      </div>
    </footer>
  );
}
```

### 3.5 — Wire Up the Layout

`app/layout.tsx` final structure:

```tsx
export default function RootLayout({ children }) {
  return (
    <html lang="en" className={...} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <Navigation />
          <main className="flex-1">{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
```

**Verify:** Click every nav link. Each should navigate instantly without a page reload. The active link should have darker text.

---

## Checkpoint ✓

Before moving to Phase 2, verify ALL of the following:

- [ ] `npm run dev` runs without errors
- [ ] All 5 routes work: `/`, `/problems`, `/lets-talk`, `/progress`, `/about`
- [ ] Navigation highlights the active route
- [ ] Theme toggle switches between light and dark
- [ ] Purple accent stays vibrant in both themes
- [ ] Fonts load: Inter for body text, Fragment Mono visible if you add `font-fragment` class
- [ ] Footer sits at the bottom of the page
- [ ] Layout is responsive (check on mobile viewport in DevTools)
- [ ] No TypeScript errors (check terminal)
- [ ] No console errors (check browser F12)

**Only proceed to Phase 2 when every box is checked.**
