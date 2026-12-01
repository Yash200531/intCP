# 3. Tailwind CSS & Styling System

Tailwind CSS is a utility-first CSS framework. Instead of writing CSS in a separate file, you add tiny classes directly to your HTML/JSX elements.

---

## Traditional CSS vs Tailwind

### Traditional CSS (old way):
```css
/* styles.css */
.card {
  padding: 24px;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
  background: white;
}
```
```html
<div class="card">Content</div>
```

### Tailwind (our way):
```tsx
<div className="p-6 rounded-lg border border-hairline bg-white">Content</div>
```

**No separate CSS file needed.** The styling IS the class names.

---

## The Tailwind Mental Model

Every class does ONE thing:

```
p-6          → padding: 24px (on all sides)
rounded-lg   → border-radius: 18px
border       → border: 1px solid
bg-white     → background-color: white
text-sm      → font-size: 14px
font-bold    → font-weight: 700
mt-4         → margin-top: 16px
```

You combine them to build any design:

```tsx
<button className="px-4 py-2 bg-primary text-white rounded-pill font-medium hover:bg-primary-focus transition-colors">
  Click me
</button>
```

This creates a purple pill button with white text that darkens on hover with a smooth transition.

---

## Spacing Scale

Tailwind uses a spacing scale where `1 unit = 4px`:

| Class | Pixels | When to use |
|-------|--------|-------------|
| `p-1` | 4px | Tiny internal spacing |
| `p-2` | 8px | Icon padding |
| `p-3` | 12px | Small button padding |
| `p-4` | 16px | Default padding |
| `p-5` | 20px | Card padding |
| `p-6` | 24px | Section padding |
| `p-8` | 32px | Large section padding |
| `p-12` | 48px | Hero section padding |

**Directions:**
- `p-4` → all sides
- `px-4` → left + right only
- `py-4` → top + bottom only
- `pt-4` → top only
- `pb-4` → bottom only
- `pl-4` → left only
- `pr-4` → right only

Same pattern works for margin (`m-4`, `mx-4`, `mt-4`, etc.)

---

## Our Color System (CSS Variables)

We don't use Tailwind's default colors. We use our own defined in `globals.css`:

```css
:root {
  --primary: #7c3aed;         /* Purple accent */
  --ink: #1d1d1f;             /* Near-black for headings */
  --ink-muted-80: #333333;    /* Dark gray for body */
  --ink-muted-48: #7a7a7a;    /* Medium gray for secondary */
  --canvas: #ffffff;          /* White background */
  --canvas-parchment: #f5f5f7; /* Off-white sections */
  --hairline: #e0e0e0;        /* Borders */
}
```

These become Tailwind classes:

| CSS Variable | Tailwind Class | Use |
|---|---|---|
| `--primary` | `text-primary`, `bg-primary` | Purple buttons, links |
| `--ink` | `text-ink` | Headings, strong text |
| `--ink-muted-80` | `text-ink-muted-80` | Body text |
| `--ink-muted-48` | `text-ink-muted-48` | Secondary/caption text |
| `--canvas` | `bg-canvas` | White background |
| `--canvas-parchment` | `bg-canvas-parchment` | Light gray sections |
| `--hairline` | `border-hairline` | Subtle borders |

### Changing the Entire Color Scheme

To change purple to blue, edit ONE line in `globals.css`:
```css
--primary: #2563eb;  /* Now everything purple becomes blue */
```

---

## Typography

| Class | Size | Use |
|-------|------|-----|
| `text-xs` | 12px | Fine print, badges |
| `text-sm` | 14px | Captions, secondary |
| `text-base` | 16px | Default body |
| `text-lg` | 18px | Slightly larger body |
| `text-xl` | 20px | Small headings |
| `text-2xl` | 24px | Section headings |
| `text-3xl` | 30px | Page titles |
| `text-4xl` | 36px | Hero text |

**Weight:**
| Class | Weight | Use |
|-------|--------|-----|
| `font-normal` | 400 | Body text |
| `font-medium` | 500 | Slightly emphasized |
| `font-semibold` | 600 | Headings, strong |
| `font-bold` | 700 | Very strong emphasis |
| `font-extrabold` | 800 | Hero headlines |

**Font families:**
- `font-text` → Inter (body text)
- `font-display` → Playfair Display (fancy headings)
- `font-fragment` → Fragment Mono (code, numbers)
- `font-mono` → Monospace fallback

---

## Flexbox — Arranging Items in a Row or Column

```tsx
// Basic horizontal row
<div className="flex items-center gap-4">
  <Avatar />
  <span>Username</span>
  <Badge>Easy</Badge>
</div>
```

| Class | What it does |
|-------|-------------|
| `flex` | Activate flexbox (items flow horizontally by default) |
| `flex-col` | Stack items vertically instead |
| `items-center` | Vertically center items |
| `items-start` | Align to top |
| `justify-center` | Horizontally center items |
| `justify-between` | Push items to opposite edges |
| `gap-4` | Add 16px space between items |
| `flex-1` | Make an item fill remaining space |
| `shrink-0` | Prevent an item from shrinking |
| `flex-wrap` | Allow items to wrap to next line |

### Common Layout Patterns

```tsx
// Navigation: logo left, links right
<nav className="flex items-center justify-between px-6 h-[52px]">
  <Logo />
  <NavLinks />
</nav>

// Card with content + action
<div className="flex items-center justify-between">
  <div className="flex flex-col">
    <span className="font-medium">Title</span>
    <span className="text-sm text-ink-muted-48">Subtitle</span>
  </div>
  <Button>Action</Button>
</div>

// Centering something on the page
<div className="flex items-center justify-center min-h-screen">
  <LoginForm />
</div>
```

---

## CSS Grid — Arranging Items in Rows AND Columns

```tsx
// 3-column card grid
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  <Card />
  <Card />
  <Card />
  <Card />  {/* Wraps to next row automatically */}
</div>
```

| Class | What it does |
|-------|-------------|
| `grid` | Activate CSS grid |
| `grid-cols-3` | 3 equal-width columns |
| `grid-cols-12` | 12-column layout (for complex layouts) |
| `col-span-8` | This item spans 8 of 12 columns |
| `col-span-4` | This item spans 4 of 12 columns |
| `gap-4` | 16px gap between all grid items |

### Our Problem Page Layout

```tsx
<div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
  <article className="lg:col-span-8">
    {/* Main content — takes 8/12 of the width */}
  </article>
  <aside className="lg:col-span-4">
    {/* Sidebar — takes 4/12 of the width */}
  </aside>
</div>
```

On mobile (`< lg` breakpoint): single column, full width.
On desktop (`lg:` 1024px+): side-by-side 8+4 layout.

---

## Responsive Design — Mobile First

Tailwind is **mobile-first**. Classes without a prefix apply to ALL screens. Prefixed classes apply from that breakpoint UP:

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
```

- **Mobile (0-767px):** 1 column
- **Tablet (768px+):** 2 columns
- **Desktop (1024px+):** 3 columns

| Prefix | Breakpoint | Device |
|--------|-----------|--------|
| (none) | 0px+ | Mobile (default) |
| `sm:` | 640px+ | Large phones |
| `md:` | 768px+ | Tablets |
| `lg:` | 1024px+ | Laptops |
| `xl:` | 1280px+ | Desktops |

### Hiding/Showing by Screen Size

```tsx
// Hidden on mobile, visible on desktop
<aside className="hidden lg:block">
  <TableOfContents />
</aside>

// Visible on mobile only, hidden on desktop
<button className="md:hidden">
  Hamburger Menu
</button>
```

---

## Hover, Focus & Transitions

```tsx
// Hover effect
<button className="bg-primary hover:bg-primary-focus">
  Darkens on hover
</button>

// Scale down on click (Apple micro-interaction)
<button className="hover:scale-[0.97] active:scale-95 transition-transform">
  Shrinks slightly when pressed
</button>

// Smooth color transition
<a className="text-ink-muted-48 hover:text-ink transition-colors">
  Fades to dark on hover
</a>

// Focus ring for accessibility
<input className="focus:ring-2 focus:ring-primary/20 focus:border-primary">
```

---

## Common Component Recipes

### Card
```tsx
<div className="border border-hairline rounded-lg bg-white p-5 shadow-sm">
  <h3 className="font-semibold text-ink">Card Title</h3>
  <p className="text-sm text-ink-muted-48 mt-2">Description</p>
</div>
```

### Badge/Pill
```tsx
<span className="text-xs font-medium text-primary bg-[rgba(124,58,237,0.06)] px-2 py-0.5 rounded-full">
  Hash Map
</span>
```

### Primary Button
```tsx
<button className="px-4 py-2 bg-primary text-white font-medium rounded-pill hover:bg-primary-focus transition-colors">
  Save
</button>
```

### Ghost Button (subtle)
```tsx
<button className="px-3 py-1.5 text-sm text-ink-muted-48 hover:text-ink hover:bg-canvas-parchment rounded-md transition-colors">
  Reply
</button>
```

### Input Field
```tsx
<input
  className="w-full border border-hairline rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
  placeholder="Search..."
/>
```

---

## The `cn()` Helper — Conditional Classes

```tsx
import { cn } from "@/lib/utils";

// cn() merges class strings and handles conflicts
<button className={cn(
  "px-4 py-2 rounded-md font-medium",  // Base classes (always applied)
  isActive 
    ? "bg-primary text-white"           // When active
    : "bg-transparent text-ink-muted-48" // When inactive
)}>
```

This is cleaner than string concatenation with template literals.

---

## Quick Debugging Tips

1. **Element too wide?** Add `overflow-hidden` to the parent
2. **Text overflowing?** Add `truncate` (adds `...`) or `break-words`
3. **Items not centering?** Make sure parent has `flex` or `grid` AND `items-center`
4. **Can't see the element?** Add `border border-red-500` temporarily to visualize boundaries
5. **Spacing looks wrong?** Use browser DevTools → hover over element to see the box model
