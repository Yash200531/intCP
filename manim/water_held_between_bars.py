"""Water Held Between Bars (LeetCode #42) — walkthrough: water-held-between-bars.

Render:  manim -qm --format=mp4 manim/water_held_between_bars.py WaterHeldBetweenBars
"""
from manim import *


class WaterHeldBetweenBars(Scene):
    def construct(self):
        heights = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]
        scale = 0.8
        base_y = -1.7
        bw = 0.72
        gap = 0.11
        total_w = len(heights) * (bw + gap)
        x0 = -total_w / 2 + bw / 2

        title = Text("Water held between bars", font_size=38, weight=BOLD).to_edge(UP, buff=0.45)
        self.play(Write(title), run_time=0.8)

        bars = VGroup()
        water = VGroup()
        water_levels = []
        for i, h in enumerate(heights):
            x = x0 + i * (bw + gap)
            if h > 0:
                bar = Rectangle(
                    width=bw, height=h * scale,
                    fill_color=GREY_B, fill_opacity=1, stroke_width=0,
                ).move_to([x, base_y + h * scale / 2, 0])
                bars.add(bar)
            # water level for this column
            left_max = max(heights[: i + 1])
            right_max = max(heights[i:])
            level = min(left_max, right_max)
            water_levels.append(level)
            if level > h:
                w = Rectangle(
                    width=bw, height=(level - h) * scale,
                    fill_color=BLUE_B, fill_opacity=0.75, stroke_width=0,
                ).move_to([x, base_y + (h + level) * scale / 2, 0])
                water.add(w)

        ground = Line([-total_w / 2 - 0.4, base_y, 0], [total_w / 2 + 0.4, base_y, 0], color=GREY_B, stroke_width=4)
        self.play(Create(ground), LaggedStart(*[GrowFromEdge(b, DOWN) for b in bars], lag_ratio=0.08, run_time=1.6))

        caption1 = Text("Water can only sit where bars on BOTH sides hold it in.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(Write(caption1), run_time=0.8)
        self.wait(1.2)

        self.play(Transform(caption1, Text("Each column fills up to the shorter of its tallest left and right bars.", font_size=26).to_edge(DOWN, buff=0.5)), run_time=0.6)
        self.play(LaggedStart(*[GrowFromEdge(w, DOWN) for w in water], lag_ratio=0.18, run_time=2.6))
        self.wait(0.5)

        total = sum(max(0, lvl - h) for lvl, h in zip(water_levels, heights))
        answer = Text(f"Trapped water = {total} units", font_size=34, weight=BOLD, color=BLUE_B).next_to(title, DOWN, buff=0.35)
        self.play(
            Transform(caption1, Text("Add up every blue unit — that is the answer.", font_size=26).to_edge(DOWN, buff=0.5)),
            Write(answer),
            run_time=1.0,
        )
        self.wait(1.6)
