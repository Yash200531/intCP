# Master Plan: Rebuilding intCP

This roadmap breaks down the construction of our proprietary engineering platform into 4 distinct phases. Do not skip ahead. Each phase builds the necessary foundation for the next.

## The Architecture

* **Framework:** Next.js (App Router)
* **Styling:** Tailwind CSS + custom CSS variables (Black/Purple theme)
* **UI Components:** Shadcn UI + Radix primitives
* **Authentication:** Clerk
* **Database:** Turso (Edge SQLite)
* **Animation:** Framer Motion

## Execution Strategy

When executing a phase, read the entire phase document first. Ensure the previous phase is 100% bug-free and compiling before moving to the next.

---

## Phase Overview

| Phase | Name | Focus | Key Deliverables |
|-------|------|-------|-----------------|
| 1 | Foundation | Project setup, styling, layout | Working homepage + nav + global styles |
| 2 | Content Engine | Dynamic routing, data layer | Problem pages + walkthroughs + code blocks |
| 3 | Authentication & Persistence | Login, save, database | Clerk auth + bookmark system + Turso |
| 4 | Community & Intelligence | Social features + SM-2 | Let's Talk feed + Spaced Repetition + Leaderboards |

---

## Phase Files

* `01-phase-foundation.md` — Scaffolding, configuration, global layout
* `02-phase-content.md` — Problem data, dynamic routes, content rendering
* `03-phase-auth-database.md` — Clerk, Turso, Server Actions, protected routes
* `04-phase-community.md` — Let's Talk, mental models, spaced repetition, leaderboards

---

## Pre-Requisites

Before starting Phase 1, ensure you have:

1. **Node.js 18+** installed (`node --version`)
2. **A Clerk account** at https://dashboard.clerk.com (free tier)
3. **A Turso account** at https://turso.tech (free tier)
4. **VS Code** (or your preferred editor) with the Tailwind CSS IntelliSense extension

---

## The Golden Rule

> Build one thing at a time. Get it working. Then build the next thing.

Do not attempt to implement authentication before the homepage renders. Do not build the database layer before dynamic routes work. Every complex system is just a stack of simple systems.
