# 2. Tailwind CSS Syntax Breakdown

Tailwind is a "utility-first" CSS framework. Instead of writing separate `.css` files, you apply tiny, single-purpose classes directly to your HTML elements.

## The Anatomy of a Tailwind Element

Let's look at a styled card component.

```tsx
1. <div className="w-full max-w-md mx-auto p-6 bg-white rounded-xl shadow-md flex flex-col gap-4 hover:shadow-lg transition-shadow">
2.   <h2 className="text-xl font-bold text-zinc-900">Sentinel Scanner</h2>
3.   <p className="text-sm text-zinc-500">System is currently active.</p>
4. </div>
```

### Line-by-Line Translation:

**Line 1: The Container**

* `w-full`: Width 100%. Take up all available space.
* `max-w-md`: Maximum width "medium" (limits it to 28rem/448px wide so it doesn't stretch infinitely on big screens).
* `mx-auto`: Margin X (left and right) is auto. This instantly centers the box horizontally.
* `p-6`: Padding 6 (adds 24px of space inside the box so text doesn't touch the edges).
* `bg-white`: Background color is white.
* `rounded-xl`: Rounds the corners to look modern (extra large radius).
* `shadow-md`: Adds a subtle drop shadow.
* `flex flex-col`: Turns on Flexbox and stacks the children vertically (column) instead of side-by-side.
* `gap-4`: Puts exactly 16px of space between the `h2` and the `p` tags.
* `hover:shadow-lg`: A **state modifier**. When the mouse hovers over this box, make the shadow larger.
* `transition-shadow`: Makes the hover effect animate smoothly instead of snapping instantly.

**Lines 2 & 3: The Text**

* `text-xl`: Text size extra large (20px).
* `font-bold`: Font weight 700.
* `text-zinc-900`: Text color is a very dark gray (almost black).
* `text-sm`: Text size small (14px).
* `text-zinc-500`: Text color is a medium, muted gray.

---

## The Spacing System

Tailwind uses a numeric scale where each number = 4px:

| Class | Pixels | Visual |
|-------|--------|--------|
| `p-0` | 0px | No padding |
| `p-1` | 4px | ▪ |
| `p-2` | 8px | ▪▪ |
| `p-3` | 12px | ▪▪▪ |
| `p-4` | 16px | ▪▪▪▪ |
| `p-5` | 20px | ▪▪▪▪▪ |
| `p-6` | 24px | ▪▪▪▪▪▪ |
| `p-8` | 32px | ▪▪▪▪▪▪▪▪ |
| `p-10` | 40px | ▪▪▪▪▪▪▪▪▪▪ |
| `p-12` | 48px | ▪▪▪▪▪▪▪▪▪▪▪▪ |

### Direction Shorthands

```
p-4   → all sides (top, right, bottom, left)
px-4  → left + right (the X axis)
py-4  → top + bottom (the Y axis)
pt-4  → top only
pr-4  → right only
pb-4  → bottom only
pl-4  → left only
```

The same directional logic applies to margin (`m-`, `mx-`, `my-`, `mt-`, etc.)

---

## The Color System

### Tailwind's Built-in Colors

Tailwind ships with a palette. Each color has shades from 50 (lightest) to 950 (darkest):

```
zinc-50   → #fafafa (almost white)
zinc-100  → #f4f4f5
zinc-200  → #e4e4e7
zinc-300  → #d4d4d8
zinc-400  → #a1a1aa
zinc-500  → #71717a (medium gray)
zinc-600  → #52525b
zinc-700  → #3f3f46
zinc-800  → #27272a
zinc-900  → #18181b (almost black)
zinc-950  → #09090b
```

### Our Custom Colors (from CSS Variables)

In intCP, we extend Tailwind with our own colors defined in `globals.css`:

```tsx
// These classes map to our CSS variables:
text-primary          → var(--primary)     → #7c3aed (purple)
text-ink              → var(--ink)         → #1d1d1f (near-black)
text-ink-muted-80     → var(--ink-muted-80) → #333333 (dark gray)
text-ink-muted-48     → var(--ink-muted-48) → #7a7a7a (medium gray)
bg-canvas             → var(--canvas)      → #ffffff (white)
bg-canvas-parchment   → var(--canvas-parchment) → #f5f5f7 (off-white)
border-hairline       → var(--hairline)    → #e0e0e0 (light gray)
```

**Why we use CSS variables:** Change `--primary: #7c3aed` to `--primary: #2563eb` in ONE place, and every purple element in the entire app becomes blue. Magic.

---

## State Modifiers

Tailwind lets you style different states by prefixing classes:

```tsx
// Hover state
<button className="bg-purple-500 hover:bg-purple-600">
  Darkens when mouse hovers
</button>

// Active state (while clicking)
<button className="scale-100 active:scale-95">
  Shrinks slightly when pressed down
</button>

// Focus state (keyboard navigation)
<input className="border-gray-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-200">
  Border turns purple when focused
</input>

// Disabled state
<button className="bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed">
  Fades when disabled
</button>

// Group hover (hover on parent affects child)
<div className="group">
  <h3 className="text-black group-hover:text-purple-600">
    Changes color when you hover the parent div
  </h3>
</div>
```

---

## Responsive Design (Mobile-First)

Every class can be prefixed with a breakpoint to only apply at that screen size and above:

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
```

**What this means:**
- `grid-cols-1` → mobile (0px+): 1 column
- `md:grid-cols-2` → tablet (768px+): 2 columns
- `lg:grid-cols-3` → desktop (1024px+): 3 columns

### Breakpoint Reference

| Prefix | Min Width | Typical Device |
|--------|-----------|---------------|
| (none) | 0px | All (mobile default) |
| `sm:` | 640px | Large phones |
| `md:` | 768px | Tablets |
| `lg:` | 1024px | Laptops |
| `xl:` | 1280px | Desktops |
| `2xl:` | 1536px | Large monitors |

### Show/Hide Elements

```tsx
// Only visible on desktop
<aside className="hidden lg:block">
  Sidebar (hidden on mobile)
</aside>

// Only visible on mobile
<button className="block md:hidden">
  Hamburger menu (hidden on desktop)
</button>
```

---

## Flexbox — Arranging Items in One Direction

### Horizontal Row (default)

```tsx
<div className="flex items-center gap-3">
  <img className="w-8 h-8 rounded-full" src="..." />
  <span>Username</span>
  <span className="ml-auto text-sm text-gray-400">2h ago</span>
</div>
```

| Class | Effect |
|-------|--------|
| `flex` | Activates flexbox |
| `items-center` | Vertically centers children |
| `items-start` | Aligns children to top |
| `items-end` | Aligns children to bottom |
| `justify-center` | Horizontally centers children |
| `justify-between` | First child left, last child right |
| `justify-end` | Push all children to the right |
| `gap-3` | 12px space between all children |
| `ml-auto` | Push this specific item to the right |
| `flex-1` | Make this item fill remaining space |

### Vertical Column

```tsx
<div className="flex flex-col gap-4">
  <h1>Title</h1>
  <p>Description</p>
  <button>Action</button>
</div>
```

Just add `flex-col` to stack vertically instead of horizontally.

---

## CSS Grid — Arranging Items in Rows AND Columns

```tsx
// Simple 3-column grid
<div className="grid grid-cols-3 gap-4">
  <div>1</div>
  <div>2</div>
  <div>3</div>
  <div>4</div>  {/* Wraps to next row */}
</div>

// 12-column layout (more control)
<div className="grid grid-cols-12 gap-8">
  <main className="col-span-8">Content (8/12 width)</main>
  <aside className="col-span-4">Sidebar (4/12 width)</aside>
</div>

// Auto-fill responsive grid
<div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-4">
  {/* Cards fill the row, wrapping when they don't fit */}
</div>
```

---

## Transitions & Animations

```tsx
// Smooth color change
<a className="text-gray-500 hover:text-black transition-colors duration-200">
  Link
</a>

// Smooth all properties
<div className="transition-all duration-300 ease-out">

// Specific property + timing
<button className="transition-transform duration-150 hover:scale-105">
  Grows on hover
</button>

// Built-in animation
<div className="animate-pulse">Loading...</div>
<div className="animate-spin">⟳</div>
```

---

## Arbitrary Values — When the Scale Isn't Enough

Sometimes you need an exact value that's not in Tailwind's scale. Use square brackets:

```tsx
// Exact pixel values
<div className="w-[350px] h-[200px]">

// Exact colors
<div className="bg-[#7c3aed] text-[rgba(255,255,255,0.9)]">

// Exact max-width
<div className="max-w-[540px]">

// CSS calc()
<div className="h-[calc(100vh-52px)]">

// Custom percentage
<div className="w-[60%]">
```

---

## Common Patterns in intCP

### Navigation Bar
```tsx
<header className="sticky top-0 z-50 h-[52px] border-b border-hairline bg-canvas/80 backdrop-blur-xl">
  <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
    <Logo />
    <NavLinks />
    <AuthButtons />
  </div>
</header>
```

Key techniques:
- `sticky top-0` → stays at top when scrolling
- `z-50` → renders above other content
- `bg-canvas/80` → 80% opacity (the `/80`)
- `backdrop-blur-xl` → frosted glass effect
- `h-[52px]` → exact height

### Card Component
```tsx
<div className="border border-[rgba(0,0,0,0.06)] rounded-lg bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
  {/* Card content */}
</div>
```

### Pill Badge
```tsx
<span className="text-xs font-medium text-primary bg-[rgba(124,58,237,0.06)] px-2 py-0.5 rounded-full">
  Sliding Window
</span>
```

### Ghost Button (minimal style)
```tsx
<button className="inline-flex items-center gap-1 text-ink-muted-48 hover:text-ink hover:bg-canvas-parchment rounded-md px-2 py-1 text-xs transition-colors">
  <Icon /> Reply
</button>
```

---

## Debugging Tips

1. **Can't see your element?** Add `border-2 border-red-500` to make its boundaries visible.
2. **Spacing looks wrong?** Right-click → Inspect Element → look at the box model.
3. **Class not working?** Make sure you don't have a conflicting class (e.g., both `p-4` and `p-6` — last one wins).
4. **Responsive not working?** Remember it's mobile-first. `lg:hidden` means "hidden on large screens", not "hidden until large screens".
5. **Custom color not showing?** Check that it's defined in `tailwind.config.ts` under `theme.extend.colors`.
