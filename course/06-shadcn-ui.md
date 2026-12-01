# 6. Shadcn UI & Component Architecture

Shadcn UI is completely different from traditional component libraries like Bootstrap or Material UI. **It is NOT an npm package.** You do not run `npm install shadcn-ui`. Instead, Shadcn provides a CLI (Command Line Interface) that copies raw, fully functional React code directly into your `components/ui/` folder. **Why?** Because it gives you 100% ownership. If you want a button to behave differently, you don't have to fight a library's rigid rules—you just open `button.tsx` and change the code.

---

## 1. The Anatomy of a Shadcn Component (e.g., The Button)

If you open `components/ui/button.tsx`, you will see something that looks like this:

```tsx
1. import * as React from "react"
2. import { Slot } from "@radix-ui/react-slot"
3. import { cva, type VariantProps } from "class-variance-authority"
4. import { cn } from "@/lib/utils"
5. 
6. const buttonVariants = cva(
7.   "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors...",
8.   {
9.     variants: {
10.      variant: {
11.        default: "bg-primary text-primary-foreground hover:bg-primary/90",
12.        destructive: "bg-red-500 text-white hover:bg-red-600",
13.        outline: "border border-input bg-background hover:bg-accent",
14.        ghost: "hover:bg-accent hover:text-accent-foreground",
15.      },
16.      size: {
17.        default: "h-10 px-4 py-2",
18.        sm: "h-9 rounded-md px-3",
19.        lg: "h-11 rounded-md px-8",
20.        icon: "h-10 w-10",
21.      },
22.    },
23.    defaultVariants: {
24.      variant: "default",
25.      size: "default",
26.    },
27.  }
28.)
```

### What is `cva` (Class Variance Authority)?

`cva` is a tool for managing different "variants" of a component. Instead of writing messy if/else statements for every color and size, `cva` lets you define:

1. **Base styles:** (Line 7) Applied to EVERY button (centered, rounded, text size).
2. **Variants:** (Line 10) Different visual styles (e.g., `destructive` makes it red).
3. **Sizes:** (Line 16) Different padding and height logic.

When you write `<Button variant="ghost" size="sm">`, `cva` automatically stitches the correct Tailwind classes together!

### How Variants Work — A Visual Map

```
<Button />
  → "inline-flex items-center... bg-primary text-primary-foreground h-10 px-4 py-2"
     (base)                      (variant: default)               (size: default)

<Button variant="ghost" size="sm" />
  → "inline-flex items-center... hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"
     (base)                      (variant: ghost)                              (size: sm)

<Button variant="destructive" size="lg" />
  → "inline-flex items-center... bg-red-500 text-white hover:bg-red-600 h-11 rounded-md px-8"
     (base)                      (variant: destructive)                 (size: lg)
```

---

## 2. Radix UI (The Invisible Foundation)

Many Shadcn components (like Tabs, Accordions, and Dialogs) import from `@radix-ui/...`.

**What is Radix?**

Building a proper dropdown menu or tab system is incredibly hard. You have to handle keyboard navigation (Arrow keys, Escape, Enter), screen readers, and focus trapping.

Radix UI is a "headless" library. It provides all the complex logic and accessibility features, but applies ZERO styling. Shadcn takes the invisible Radix logic and wraps it in beautiful Tailwind CSS.

### Example: How Shadcn Tabs Work Under the Hood

```tsx
// What you write:
<Tabs defaultValue="walkthrough">
  <TabsList>
    <TabsTrigger value="walkthrough">Official</TabsTrigger>
    <TabsTrigger value="community">Community</TabsTrigger>
  </TabsList>
  <TabsContent value="walkthrough">Content A</TabsContent>
  <TabsContent value="community">Content B</TabsContent>
</Tabs>
```

```
What Radix handles for you (invisible):
✅ Clicking a tab switches the content
✅ Arrow keys move between tabs
✅ Enter/Space activates a tab
✅ aria-selected is set correctly for screen readers
✅ Only the active TabsContent is rendered
✅ Focus management (no focus trapping bugs)

What Shadcn adds on top:
🎨 Tailwind classes for the pill-shaped tab list
🎨 Active state styling (white background, shadow)
🎨 Transition animations between states
```

### The Radix Components We Use in intCP

| Radix Primitive | Shadcn Component | What It Does |
|----------------|-----------------|-------------|
| `@radix-ui/react-tabs` | `<Tabs>` | Tab switching (walkthrough vs community) |
| `@radix-ui/react-dropdown-menu` | `<DropdownMenu>` | Profile menu in nav |
| `@radix-ui/react-avatar` | `<Avatar>` | User profile pictures |
| `@radix-ui/react-progress` | `<Progress>` | Review queue progress bar |
| `@radix-ui/react-toggle` | `<Toggle>` | Save/unsave bookmark button |

---

## 3. The Magic `cn()` Utility

You will see `cn()` used in almost every file in this project. It lives in `lib/utils.ts`.

```tsx
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

### Why do we need it?

Tailwind has a major flaw when combining classes. If a component defaults to `p-4` (padding 16px), but you pass a custom prop `className="p-8"`, the browser gets confused: `class="p-4 p-8"`. The browser might just pick the first one it sees.

`cn()` solves this by intelligently merging them.

1. **`clsx`:** Allows us to conditionally add classes (e.g., `isActive && "bg-blue-500"`).
2. **`tailwind-merge`:** Looks for conflicting classes and deletes the old ones. It turns `"p-4 p-8"` into just `"p-8"`.

### Without `cn()` — Broken

```tsx
// Component sets p-4, user passes p-8
className="p-4 p-8"
// Browser sees BOTH — unpredictable result!
```

### With `cn()` — Fixed

```tsx
className={cn("p-4", "p-8")}
// Output: "p-8" — tailwind-merge removes the conflict
```

### Conditional Classes

```tsx
className={cn(
  "px-4 py-2 rounded-md font-medium",      // Always applied
  isActive && "bg-primary text-white",       // Only when active
  !isActive && "bg-transparent text-gray-500", // Only when inactive
  className                                   // Custom classes from parent
)}
```

Whenever you are passing custom `className` props into a component, ALWAYS wrap it in `cn()`!

```tsx
// Inside a component:
<div className={cn("base-class bg-white", className)}>
```

---

## 4. The `Slot` Component (Composition Magic)

You'll see this in Shadcn's Button component:

```tsx
import { Slot } from "@radix-ui/react-slot"

function Button({ asChild, ...props }) {
  const Comp = asChild ? Slot : "button";
  return <Comp {...props} />;
}
```

### What does `asChild` do?

It lets you use the Button's styling on a DIFFERENT element:

```tsx
// Normal button
<Button>Click me</Button>
// Renders: <button class="...">Click me</button>

// Button styling on a Link (for navigation)
<Button asChild>
  <Link href="/problems">Go to Problems</Link>
</Button>
// Renders: <a href="/problems" class="...">Go to Problems</a>
```

**Why?** Sometimes you need a button that navigates (which should be an `<a>` tag for SEO), but you want it to LOOK like a button. `asChild` merges the Button's styles onto whatever child element you provide.

---

## 5. How to Add a New Shadcn Component

```bash
# Step 1: Run the CLI
npx shadcn@latest add dialog

# Step 2: It copies the code into your project
# → components/ui/dialog.tsx (now yours to modify!)

# Step 3: Import and use it
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog"
```

### What the CLI Actually Does

1. Checks your `tailwind.config.ts` for the correct paths
2. Downloads the component source code from GitHub
3. Copies it into `components/ui/` as a regular `.tsx` file
4. Installs any required Radix dependency (`@radix-ui/react-dialog`)

After this, the code is YOURS. Shadcn never touches it again. You can modify it freely.

---

## 6. Our Custom Shadcn Components in intCP

### `components/ui/button.tsx`
```tsx
// Usage:
<Button variant="default">Primary Purple</Button>
<Button variant="ghost">Subtle</Button>
<Button variant="outline">Bordered</Button>
<Button size="sm">Small</Button>
<Button size="icon"><SearchIcon /></Button>
```

### `components/ui/card.tsx`
```tsx
// Usage:
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>
    Body content here
  </CardContent>
</Card>
```

### `components/ui/tabs.tsx`
```tsx
// Usage (controlled):
<Tabs value={activeTab} onValueChange={setActiveTab}>
  <TabsList>
    <TabsTrigger value="a">Tab A</TabsTrigger>
    <TabsTrigger value="b">Tab B</TabsTrigger>
  </TabsList>
  <TabsContent value="a">Content A</TabsContent>
  <TabsContent value="b">Content B</TabsContent>
</Tabs>
```

### `components/ui/avatar.tsx`
```tsx
// Usage:
<Avatar className="h-8 w-8">
  <AvatarImage src={user.imageUrl} alt={user.name} />
  <AvatarFallback>YK</AvatarFallback>  {/* Shows initials if image fails */}
</Avatar>
```

### `components/ui/dropdown-menu.tsx`
```tsx
// Usage:
<DropdownMenu>
  <DropdownMenuTrigger>
    <Avatar /> {/* Click this to open */}
  </DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuItem>Account</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem>Log out</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

### `components/ui/toggle.tsx`
```tsx
// Usage:
<Toggle pressed={isSaved} onPressedChange={handleToggle}>
  <BookmarkIcon />
</Toggle>
```

### `components/ui/progress.tsx`
```tsx
// Usage:
<Progress value={40} className="h-2 [&>div]:bg-primary" />
// Shows a 40% filled progress bar in purple
```

---

## 7. Customizing Shadcn Components

Because the code is in YOUR project, you can modify anything:

### Change the Button's Border Radius

```tsx
// components/ui/button.tsx
const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-pill ...",
  //                                       ^^^^^^^^^^^^
  //                                 Changed from rounded-md to rounded-pill!
)
```

### Add a New Variant

```tsx
variants: {
  variant: {
    default: "bg-primary text-white",
    destructive: "bg-red-500 text-white",
    // Add your own:
    success: "bg-green-500 text-white hover:bg-green-600",
  },
}

// Now you can use:
<Button variant="success">Saved!</Button>
```

### Override Styles with `className`

```tsx
// The cn() utility handles conflicts properly
<Button className="rounded-full px-8">
  Custom shaped button
</Button>
```

---

## 8. The Mental Model — Layered Architecture

```
┌─────────────────────────────────────────────┐
│ YOUR CODE (app/page.tsx, components/*.tsx)    │
│ Uses <Button>, <Card>, <Tabs> etc.          │
├─────────────────────────────────────────────┤
│ SHADCN UI (components/ui/*.tsx)              │
│ Pretty Tailwind styles + cva variants       │
│ YOU OWN THIS CODE — modify freely           │
├─────────────────────────────────────────────┤
│ RADIX UI (@radix-ui/*)                      │
│ Invisible logic: keyboard, focus, a11y      │
│ Don't touch — it's an npm dependency        │
├─────────────────────────────────────────────┤
│ TAILWIND CSS                                │
│ Utility classes → real CSS                  │
├─────────────────────────────────────────────┤
│ BROWSER (DOM)                               │
│ Renders the final HTML + CSS                │
└─────────────────────────────────────────────┘
```

Each layer has a clear responsibility:
- **Your code:** WHAT to render and WHEN
- **Shadcn:** HOW it looks (colors, spacing, radii)
- **Radix:** HOW it behaves (keyboard, accessibility, state)
- **Tailwind:** The CSS engine that makes classes work
- **Browser:** The final rendering target
