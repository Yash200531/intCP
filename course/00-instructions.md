# How to Study Your Codebase: The Master Guide

As a first-year engineering student, you are currently building full-stack systems that most developers don't encounter until much later in their careers. Reading about code is helpful, but the only way to truly understand it is to break it, fix it, and trace it.

Treat this `course/` folder as your primary textbook. Here is exactly how to use it.

---

## 1. The Recommended Reading Order

Do not try to read everything at once. Start with the visuals, move to the logic, and end with the database.

1. **`02-tailwind-css.md` & `03-tailwind-styling.md`**
   Start here. CSS gives you immediate visual feedback. It is the easiest way to build confidence.

2. **`06-shadcn-ui.md`**
   Read this next to understand how the Tailwind classes are wrapped into reusable blocks like Buttons and Cards.

3. **`01-typescript-react.md`**
   Once the app looks good, learn how it "thinks." This file explains the memory (`useState`) and the rules (`TypeScript`).

4. **`04-framer-motion.md`**
   Learn how to add polish and smooth transitions to the UI elements you just learned how to build.

5. **`05-backend-database.md` & `05-database-auth.md`**
   Save this for last. This is the hardest part: how data travels from the browser, through the server, into Turso, and back.

---

## 2. The "Trace a Feature" Method

The absolute best way to understand a complex app is to pick **one single button** and trace its journey through the entire stack. Let's use the "Upvote" button on the Let's Talk page as an exercise. Open your code editor and follow this path:

* **Find the visual:** Open the file where the button lives. Look at the `className` to see how Tailwind makes it look.

* **Find the trigger:** Look for the `onClick={...}` event on that button. What function does it call?

* **Find the memory:** Scroll up to see the `useState` variable that holds the vote count. How does the click change this memory?

* **Find the backend (if applicable):** If it saves to a database, follow the Next.js Server Action import (`"use server"`) to see the exact SQL command sent to Turso.

Tracing one feature from the UI all the way down to the database will teach you more than reading 100 pages of documentation.

---

## 3. Safe Experiments to Try Right Now

Reading is passive. Coding is active. Try these 4 safe experiments to test your understanding. If you break something, you can always hit `Ctrl + Z` (Undo).

* **The UI Test:** Open `app/globals.css` and change `--primary: #7c3aed;` to `#10b981;` (Emerald Green). Watch the entire app transform instantly.

* **The React Test:** Open `components/PostCard.tsx`. Find the `useState` for the vote count and change its initial starting number from `0` to `100`.

* **The Framer Test:** Open the file containing your `HeroBadge` or a `motion.div`. Change the transition `duration` from `0.3` to `3.0`. Watch the animation happen in extreme slow motion.

* **The Routing Test:** Create a new folder inside `app/` called `sandbox`. Inside it, create a `page.tsx` file. Write a simple `export default function Sandbox() { return <h1>Hello World</h1> }`. Go to `localhost:3000/sandbox` in your browser.

---

## 4. When You Get Stuck

1. **Check the Terminal:** If the screen goes white, look at your terminal. Next.js almost always tells you exactly which file and line number caused the crash.

2. **Read the Red Squiggles:** If TypeScript puts a red line under your code, hover over it. It is trying to warn you about a missing prop or wrong data type.

3. **Use `console.log()`:** If a variable isn't doing what you expect, type `console.log(variableName)` right before the `return` statement and check your browser's developer console (F12).

---

## 5. The Files in This Folder

| File | Topic | Difficulty |
|------|-------|-----------|
| `00-instructions.md` | This study guide | — |
| `01-typescript-react.md` | TypeScript types + React hooks | ⭐⭐ |
| `02-tailwind-css.md` | Tailwind utility classes | ⭐ |
| `02-nextjs-routing.md` | Next.js App Router + Server Actions | ⭐⭐⭐ |
| `03-tailwind-styling.md` | Extended styling patterns | ⭐ |
| `04-framer-motion.md` | Animations with Framer Motion | ⭐⭐ |
| `05-backend-database.md` | Database + Auth overview | ⭐⭐⭐ |
| `05-database-auth.md` | Server Actions + Turso + Clerk | ⭐⭐⭐ |
| `06-shadcn-ui.md` | Shadcn, Radix, cva, cn() | ⭐⭐ |

---

## 6. The Growth Mindset

You have built an incredible foundation. Here is what separates beginners from experts:

* **Beginners** read tutorials and follow instructions exactly.
* **Intermediates** modify existing code and understand why it works.
* **Experts** trace problems backwards from the error to the root cause.

You are already at the intermediate stage because you BUILT this system. The next step is to deliberately break things and practice fixing them. That's how expertise forms.

Now, go break things and learn how to put them back together. 🚀
