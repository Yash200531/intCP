# 1. TypeScript & React Syntax Breakdown

React is a library for building user interfaces. TypeScript is just JavaScript with strict rules (types) added on top so you catch errors before you run the code.

## The Anatomy of a Component

Here is a standard React component written in TypeScript. Let's break down every single line.

```tsx
1.  "use client";
2.  import { useState } from "react";
3.  
4.  interface ButtonProps {
5.    label: string;
6.    initialCount?: number;
7.  }
8.  
9.  export default function CounterButton({ label, initialCount = 0 }: ButtonProps) {
10.   const [count, setCount] = useState<number>(initialCount);
11. 
12.   return (
13.     <button onClick={() => setCount(count + 1)}>
14.       {label} - Clicked {count} times
15.     </button>
16.   );
17. }
```

### Line-by-Line Translation:

* **Line 1 (`"use client";`):** Tells Next.js this file needs to run in the user's browser because it has interactive elements (clicks, state).

* **Line 2 (`import...`):** Grabs the `useState` tool from React's core library.

* **Lines 4-7 (`interface ButtonProps`):** This is **TypeScript**. It creates a strict contract. It says, "Anyone using this component MUST provide a `label` that is text, and MAY provide an `initialCount` that is a number." The `?` makes it optional.

* **Line 9 (`export default function...`):** Defines the component. `export default` means other files can import it. Inside the parentheses, we extract `label` and `initialCount` from the props, and tell TypeScript to enforce the `ButtonProps` rules.

* **Line 10 (`const [count, setCount] = useState<number>(...)`):** This is React **State**.
  * `count` is the current memory variable.
  * `setCount` is the *only* function allowed to change that memory.
  * `<number>` tells TypeScript this memory can only ever hold numbers.

* **Line 12-16 (`return (...)`):** This is **JSX** (HTML mixed with JavaScript).
  * **Line 13 (`onClick={() => ...}`):** An event listener. When clicked, it fires an anonymous arrow function `() =>` that tells React to update the count.
  * **Line 14 (`{label}`):** The curly braces `{}` are magic windows. They let you inject JavaScript variables directly into the HTML.

---

## Key TypeScript Concepts

### Types — The Building Blocks

```typescript
// Primitive types
let name: string = "Yash";
let age: number = 21;
let isActive: boolean = true;

// Array types
let tags: string[] = ["Array", "Hash Table"];
let scores: number[] = [1, 2, 3, 4, 5];

// Object type (interface)
interface Problem {
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";  // Union type — only these 3 values allowed
  tags: string[];
  number: number;
}
```

### Why Types Matter

Without TypeScript:
```javascript
// This compiles fine but CRASHES at runtime
function greet(name) {
  return name.toUpperCase();  // What if name is undefined?
}
greet();  // 💥 Runtime error!
```

With TypeScript:
```typescript
function greet(name: string) {
  return name.toUpperCase();
}
greet();  // ❌ TypeScript catches this BEFORE you run the code
//    ^ Error: Expected 1 argument, got 0
```

### Common Patterns You'll See in intCP

```typescript
// Optional props (the ? means "this might not be provided")
interface CardProps {
  title: string;          // Required
  description?: string;   // Optional
}

// Generic types (the <T> means "this works with any type")
const [count, setCount] = useState<number>(0);     // State holds a number
const [text, setText] = useState<string>("");       // State holds a string
const [items, setItems] = useState<string[]>([]);  // State holds an array of strings

// Async functions with return types
async function saveProblem(slug: string): Promise<{ success: boolean }> {
  // Returns a promise that resolves to an object with a success boolean
}

// Record type (an object where all keys are strings and all values are a specific type)
const COLORS: Record<string, string> = {
  Easy: "text-green-600",
  Medium: "text-yellow-600",
  Hard: "text-red-600",
};
```

---

## React Hooks — The Tools

Hooks are special functions that let components "hook into" React features.

### useState — Memory

```tsx
const [value, setValue] = useState(initialValue);

// Example: tracking if a menu is open
const [menuOpen, setMenuOpen] = useState(false);

// Toggle it:
<button onClick={() => setMenuOpen(!menuOpen)}>Toggle</button>
```

### useEffect — Side Effects (run code after render)

```tsx
useEffect(() => {
  // This runs AFTER the component appears on screen
  console.log("Component mounted!");
  
  // This runs when the component is REMOVED from screen
  return () => console.log("Component unmounted!");
}, []);  // Empty array = run only once

useEffect(() => {
  // This runs every time `slug` changes
  fetchData(slug);
}, [slug]);  // Dependency array — re-run when slug changes
```

### useCallback — Memoize functions

```tsx
// Without useCallback: function is recreated every render
const handleClick = () => { /* ... */ };

// With useCallback: function is only recreated when dependencies change
const handleClick = useCallback(() => {
  saveProblem(slug);
}, [slug]);
```

### useRef — Reference to a DOM element

```tsx
const buttonRef = useRef<HTMLButtonElement>(null);

// Later, you can access the actual DOM element:
buttonRef.current?.focus();  // Focus the button

// In JSX:
<button ref={buttonRef}>Click me</button>
```

---

## JSX — HTML + JavaScript

JSX is NOT real HTML. It's a syntax that React converts to real DOM elements.

### Key Differences from HTML

| HTML | JSX |
|------|-----|
| `class="..."` | `className="..."` |
| `for="..."` | `htmlFor="..."` |
| `onclick="..."` | `onClick={...}` |
| `<br>` | `<br />` (must self-close) |
| `style="color: red"` | `style={{ color: 'red' }}` |

### Conditional Rendering

```tsx
// Show/hide based on a condition
{isLoggedIn && <span>Welcome!</span>}

// If/else in JSX
{isLoggedIn ? <UserButton /> : <LoginButton />}

// Rendering lists
{problems.map((problem) => (
  <ProblemCard key={problem.slug} problem={problem} />
))}
```

### The `key` Prop

When rendering lists, React needs a unique `key` for each item so it can efficiently update the DOM:

```tsx
// ✅ Good — unique identifier
{items.map((item) => <Card key={item.id} />)}

// ❌ Bad — using array index (causes bugs when items reorder)
{items.map((item, index) => <Card key={index} />)}
```
