# intCP

Interactive, animated walkthroughs for coding-practice problems — live at [intcp.online](https://intcp.online).

Every problem gets a full page: the intuition and approach steps with a dry run, easy-to-follow Java and C++ solutions, complexity notes, common pitfalls, an interactive step-by-step animation, a Manim-style animation drawn live in the browser where one exists, and per-problem Further Reading links. No jumping straight to a readymade solution, and no googling tutorials one problem at a time.

Built in the open — contributions, issues, suggestions and features are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Pages

- `/` — home, with live counts (walkthroughs from site data; LeetCode solved count fetched hourly with a daily sync fallback)
- `/problems` — all walkthroughs, searchable and filterable
- `/problems/[slug]` — a single walkthrough with its animation and Further Reading
- `/collections` — walkthroughs grouped into pattern collections, built together with the community on GitHub
- `/manim` — Manim animation gallery (rendered live in the browser, no video files); matching animations are also embedded on their walkthroughs
- `/about` — about the project and its author
- `/lets-talk` — community page (coming soon)

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS v4, shadcn/ui components, Lucide icons
- GSAP and Motion for the interactive visualizations
- TinyFish TinySearch (server-side) for per-problem Further Reading
- Deployed on an Oracle Cloud VM behind Caddy; GitHub Actions builds and ships every push to `main`

## Local setup

```bash
npm install
cp .env.local.example .env.local   # set TINYFISH_API_KEY (server-side only, never commit it)
npm run dev                        # http://localhost:3000
```

Checks before any PR:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Project structure

- `app/` — routes: home, problems, collections, manim, about, lets-talk, and the TinySearch API route
- `lib/problems.ts` — walkthrough data (the source of truth for pages and counts)
- `lib/collections.ts` — pattern collections, derived from problem tags
- `lib/manim.ts` — Manim animation registry for the gallery and walkthrough embeds
- `lib/animationMap.ts` — maps each walkthrough slug to its interactive animation
- `components/animations/` — one interactive animation per walkthrough
- `manim/` — ManimCE scene sources, kept as the design reference; the shipped animations are their client-side recreations in `components/manim/scenes/` (no video/poster media is deployed)
- `deploy/` — Caddyfile, systemd unit, server setup script and deploy notes
- `docs/` — project analysis, course notes and roadmap (historical drafts in `docs/archive/`)

## Deployment

Pushing to `main` deploys automatically via GitHub Actions (`.github/workflows/deploy.yml`): it builds the app, ships the source to the Oracle Cloud VM, installs, rebuilds and restarts the service. See [deploy/DEPLOY.md](deploy/DEPLOY.md) for details, server layout and the manual fallback script.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, the env/secrets rules, how to add a walkthrough or a Manim animation, and the required checks.
