# Manim animations for intCP

Each `.py` file here renders one short, original ManimCE animation that teaches
the intuition behind a walkthrough on intcp.online. The rendered, compressed
video and its poster frame live in `public/manim/`; the page `/manim` is the
gallery, and each video is also embedded on its matching walkthrough page.

## Render one animation

```bash
pip install "manim==0.19.0"   # plus ffmpeg on your PATH
manim -qm --format=mp4 manim/water_held_between_bars.py WaterHeldBetweenBars
```

`-qm` is 720p. Then compress for the web and take a poster frame, e.g.:

```bash
ffmpeg -i <rendered>.mp4 -vcodec libx264 -crf 28 -preset medium -an public/manim/water-held-between-bars.mp4
ffmpeg -ss 6 -i public/manim/water-held-between-bars.mp4 -frames:v 1 public/manim/water-held-between-bars-poster.jpg
```

## Add a new one

1. Add the scene `.py` here (one file per animation, named after the walkthrough slug).
2. Render + compress it into `public/manim/<slug>.mp4` with a `<slug>-poster.jpg`.
3. Register it in `lib/manim.ts` — the `/manim` gallery and the walkthrough embed pick it up from there automatically, no other wiring needed.
4. Keep animations short (roughly 15-35 seconds), text-only (no LaTeX), and correct: show the real example from the walkthrough.
