# 4. Framer Motion Syntax Breakdown

Framer Motion is the library we use to make things move. Instead of writing complex CSS keyframes, we replace standard HTML tags with `<motion.tag>` and give them simple instructions.

## The Anatomy of an Animation

Here is a standard fade-up animation.

```tsx
1. import { motion, AnimatePresence } from "framer-motion";
2. 
3. export default function FadeCard({ isVisible }) {
4.   return (
5.     <AnimatePresence>
6.       {isVisible && (
7.         <motion.div
8.           initial={{ opacity: 0, y: 20 }}
9.           animate={{ opacity: 1, y: 0 }}
10.          exit={{ opacity: 0, y: -20 }}
11.          transition={{ duration: 0.3, ease: "easeOut" }}
12.        >
13.          Animated Content
14.        </motion.div>
15.      )}
16.    </AnimatePresence>
17.  );
18. }
```

### Line-by-Line Translation:

* **Line 1 (`import...`):** Brings in the `motion` component (the engine) and `AnimatePresence` (the garbage collector that allows exit animations).

* **Line 5 (`<AnimatePresence>`):** React normally deletes components instantly when they are removed. This wrapper tells React: "Wait! Let the component finish its exit animation before you delete it from the screen."

* **Line 6 (`{isVisible && (`):** Standard React conditional rendering. If true, render the div.

* **Line 7 (`<motion.div>`):** This is just a normal `<div>`, but supercharged with animation powers.

* **Line 8 (`initial=...`):** The starting state *before* the element appears. Here, it is completely invisible (`opacity: 0`) and pushed 20 pixels down the Y-axis (`y: 20`).

* **Line 9 (`animate=...`):** The target state. Framer Motion will automatically calculate the math to move from `initial` to this state. It becomes fully visible (`opacity: 1`) and moves to its natural position (`y: 0`).

* **Line 10 (`exit=...`):** What happens when `isVisible` becomes false. It fades out and moves 20 pixels UP (`y: -20`) before being deleted.

* **Line 11 (`transition=...`):** Controls the timing. It takes 0.3 seconds and uses an "easeOut" curve (starts fast, slows down at the end for a natural Apple-style feel).

---

## The `layout` Prop — Automatic Layout Animations

This is Framer Motion's most powerful feature. It animates size and position changes automatically.

```tsx
<motion.div layout>
  {/* When this div's width or position changes, it animates smoothly */}
</motion.div>
```

### Real Example: Our Hero Badge

```tsx
<motion.span
  layout
  transition={{ type: "spring", stiffness: 300, damping: 30 }}
  className="inline-flex px-6 py-3 rounded-2xl bg-primary"
>
  <RotatingText texts={["Debug", "Optimize", "Visualize"]} />
</motion.span>
```

**What `layout` does here:** When the text changes from "Debug" (short) to "Visualize" (long), the purple pill needs to grow wider. Without `layout`, it snaps. With `layout`, it smoothly expands with spring physics.

---

## The `layoutId` Prop — Shared Element Transitions

This creates the "magic move" effect where an element appears to fly between positions.

```tsx
// Tab 1 button
<Link href="/tab1">
  {isActive && (
    <motion.span
      layoutId="active-tab-indicator"
      className="absolute inset-0 bg-white rounded-md"
    />
  )}
  Tab 1
</Link>

// Tab 2 button
<Link href="/tab2">
  {isActive && (
    <motion.span
      layoutId="active-tab-indicator"  // ← SAME layoutId!
      className="absolute inset-0 bg-white rounded-md"
    />
  )}
  Tab 2
</Link>
```

**How it works:** When you click Tab 2, React removes the indicator from Tab 1 and adds it to Tab 2. Because both share `layoutId="active-tab-indicator"`, Framer Motion makes it SLIDE from one position to the other instead of disappearing and reappearing.

This is exactly how our `NavShiftTabs` work — the active tab background glides between tabs.

---

## Spring vs Tween Transitions

### Tween (duration-based)
```tsx
transition={{ duration: 0.3, ease: "easeOut" }}
```
Moves from A to B in exactly 0.3 seconds. Predictable, simple.

### Spring (physics-based)
```tsx
transition={{ type: "spring", stiffness: 300, damping: 30 }}
```
Simulates a physical spring. More natural, can overshoot and bounce back.

| Parameter | What it controls | Higher value = |
|-----------|-----------------|----------------|
| `stiffness` | How "tight" the spring is | Snappier, faster |
| `damping` | How quickly it stops bouncing | Less bouncy, more controlled |
| `mass` | How "heavy" the object feels | Slower, more momentum |
| `bounce` | Bounciness (0-1) | More elastic overshoot |

**Apple-style feel:** `stiffness: 300, damping: 30` (snappy with no bounce)
**Playful/elastic feel:** `stiffness: 200, damping: 15` (bouncy)
**Heavy/dramatic:** `stiffness: 100, damping: 20, mass: 2` (slow and weighty)

---

## The `useMotionValue` and `useSpring` Hooks

These give you fine-grained control for interactive animations (like our 3D tilt cards).

```tsx
"use client";
import { motion, useMotionValue, useSpring } from "framer-motion";

export default function TiltCard({ children }) {
  // Raw motion values (updated without re-rendering React)
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  
  // Smoothed versions with spring physics
  const smoothX = useSpring(rotateX, { stiffness: 150, damping: 30 });
  const smoothY = useSpring(rotateY, { stiffness: 150, damping: 30 });

  function handleMouse(e) {
    // Calculate rotation based on mouse position
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) / rect.width;
    const y = (e.clientY - rect.top - rect.height / 2) / rect.height;
    rotateX.set(y * -10);  // Tilt up/down
    rotateY.set(x * 10);   // Tilt left/right
  }

  return (
    <motion.div
      onMouseMove={handleMouse}
      onMouseLeave={() => { rotateX.set(0); rotateY.set(0); }}
      style={{ rotateX: smoothX, rotateY: smoothY }}
    >
      {children}
    </motion.div>
  );
}
```

**Why `useMotionValue` instead of `useState`?**
- `useState` triggers a React re-render on every change (60+ times/second during mouse move = laggy)
- `useMotionValue` updates the DOM directly without re-rendering React (silky smooth)

---

## `whileHover` and `whileTap` — Quick Interactions

```tsx
// Scale up on hover, shrink on click
<motion.button
  whileHover={{ scale: 1.05 }}
  whileTap={{ scale: 0.95 }}
>
  Click me
</motion.button>

// Rotate on hover
<motion.div whileHover={{ rotate: 5 }}>
  Tilts slightly
</motion.div>
```

These are shortcuts that automatically handle enter/leave states.

---

## Stagger Animations (Animating Lists)

When multiple items enter together, stagger them for a polished cascading effect:

```tsx
const container = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.1,  // 100ms delay between each child
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

<motion.ul variants={container} initial="hidden" animate="show">
  <motion.li variants={item}>Item 1</motion.li>  {/* Appears first */}
  <motion.li variants={item}>Item 2</motion.li>  {/* 100ms later */}
  <motion.li variants={item}>Item 3</motion.li>  {/* 200ms later */}
</motion.ul>
```

---

## How We Use Framer Motion in intCP

### 1. NavShiftTabs (layoutId)
The active tab indicator slides between navigation items.

### 2. HeroBadge (layout)
The purple badge smoothly resizes as the RotatingText changes words.

### 3. TiltedCard (useMotionValue + useSpring)
Problem cards tilt in 3D based on mouse position.

### 4. RotatingText (AnimatePresence + stagger)
Characters animate in one by one when the word changes.

### 5. PostCard Interactions (whileTap)
Upvote/downvote buttons have a subtle scale effect on click.

---

## Common Patterns Cheat Sheet

```tsx
// Fade in when component mounts
<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>

// Slide up from below
<motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>

// Scale in (pop effect)
<motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>

// Smooth width change
<motion.div layout style={{ width: isOpen ? 300 : 100 }}>

// Animate between two components
<AnimatePresence mode="wait">
  {showA ? (
    <motion.div key="a" exit={{ opacity: 0 }}>A</motion.div>
  ) : (
    <motion.div key="b" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>B</motion.div>
  )}
</AnimatePresence>
```

---

## Important Notes for Next.js

1. **Always use `"use client"`** — Framer Motion requires browser APIs (DOM, mouse events). It cannot run on the server.

2. **Import from `"motion/react"`** — In our project, we use the newer import path `motion/react` instead of `framer-motion` (they're the same library, just a different import style).

3. **`layout` can be expensive** — Don't put `layout` on every element. Use it intentionally on elements that actually change size/position.

4. **`AnimatePresence` needs `key`** — When toggling between components, each one needs a unique `key` prop so Framer Motion can track them.
