# Manim animations for intCP — design sources

Each `.py` file here is the original ManimCE scene that teaches the intuition
behind a walkthrough on intcp.online.

**The shipped animation is not a video.** intCP recreates each scene as a
client-side JS/SVG animation in `components/manim/scenes/` and draws it live
in the visitor's browser, so the server stores and sends no Manim media at
all. The `.py` files stay in the repo as the design reference the JS scenes
were recreated from (same example, same order, same labels and values) —
they are not rendered at runtime and not deployed.

The `/manim` page is the gallery, and each animation is also embedded on its
matching walkthrough page.

## Add a new one

1. Write the ManimCE scene here as the design spec (one file per animation,
   named after the walkthrough slug), and keep it updated alongside the
   shipped version.
2. Recreate it faithfully as a browser scene in
   `components/manim/scenes/<SceneName>Scene.tsx`: a pure function of time
   (`time` in seconds, `0..durationSeconds`) drawing the same concept, order,
   key visuals, labels and values. Keep it smooth, with play/pause/replay and
   scrub handled by the shared `components/manim/ManimPlayer.tsx` — scenes
   receive only `time`, they do not manage playback themselves.
3. Register it in `lib/manimAnimationMap.ts` (slug -> scene loader, so the
   scene ships as its own lazy chunk) and in `lib/manim.ts` (title, topic,
   description, `problemSlug`, `sourceFile`, `durationSeconds`). The
   `/manim` gallery and the walkthrough embed pick it up from there
   automatically, no other wiring needed.
4. Do not add any media files — no videos or poster images in `public/`.
5. Keep animations short (roughly 10–20 seconds), text-only (no LaTeX), and
   correct: show the real example from the walkthrough.

## Rendering a `.py` locally (optional, design previews only)

You may render a scene locally to check the design before recreating it:

```bash
pip install "manim==0.19.0"   # plus ffmpeg on your PATH
manim -qm --format=mp4 manim/water_held_between_bars.py WaterHeldBetweenBars
```

Rendered output is a local preview aid only — never commit it or deploy it;
the JS scene in `components/manim/scenes/` is what ships.
