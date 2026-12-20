# Contributing to intCP

Thanks for helping build intCP — interactive, animated walkthroughs for coding problems, live at [intcp.online](https://intcp.online). Issues, suggestions and features are welcome, and so are pull requests.

## Setup

You need Node.js 22 (the version CI uses) and npm.

```bash
git clone https://github.com/Yash200531/intCP.git
cd intCP
npm install
cp .env.local.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables and secrets

- Copy `.env.local.example` to `.env.local` and fill in values there only. `.env.local` is gitignored — never commit it.
- `TINYFISH_API_KEY` is a server-side secret used by the Further Reading (TinySearch) feature. Keep it server-only: never rename it to `NEXT_PUBLIC_*`, never paste a real key into a commit, issue or PR.
- Only add a new env var here if the code actually reads it. Update `.env.local.example` in the same PR.

## Checks (must pass before opening a PR)

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Adding a walkthrough

1. Add the problem's data to `lib/problems.ts`, following the shape of the existing entries: an intCP-style title/slug, the original problem number and link, your own-words description, examples and constraints, approach steps with a dry run, easy-to-follow Java and C++ solutions, complexity notes, common pitfalls, and a pattern takeaway.
2. Add its step animation as a component in `components/animations/` and register it in `lib/animationMap.ts`. The animation must match the walkthrough's approach and handle the example input correctly.
3. Check the built page renders the steps, code tabs and animation, then run the checks above.

## Adding a Manim animation

The shipped Manim animations are client-side: each scene is recreated in JS/SVG and drawn live in the visitor's browser — no video or poster files are deployed. The ManimCE sources in `manim/` are the design reference, not a runtime step.

1. Write (or update) the ManimCE scene in `manim/` as the design spec.
2. Recreate it faithfully in `components/manim/scenes/<SceneName>Scene.tsx` — a pure function of `time` (seconds) with the same example, order, labels and values. The shared `components/manim/ManimPlayer.tsx` already provides play/pause/replay/scrub, so scenes only draw.
3. Register the scene in `lib/manimAnimationMap.ts` under the walkthrough slug (one lazy chunk per scene), and add its entry to `lib/manim.ts` (`problemSlug`, `sourceFile`, `durationSeconds`, …). The `/manim` gallery and the walkthrough embed both pick entries up from there automatically — no other wiring needed, and no media files in `public/`.

## Pull request flow

1. Fork the repo and work on a branch (not `main`).
2. Keep changes focused: one walkthrough, one animation, or one fix per PR where you can.
3. Run lint, `tsc --noEmit` and the build, and mention the results in the PR.
4. Describe what changed and link any related issue.

Pushing to `main` deploys automatically via GitHub Actions (`.github/workflows/deploy.yml` builds and ships to the production server), so please keep `main` green and buildable.

## Reporting issues

Open an issue with the page/question involved, what you expected, what happened, and steps to reproduce — a screenshot helps for visual problems.
