"""First Faulty Release (LeetCode #278) — walkthrough: first-faulty-release.

Render:  manim -qm --format=mp4 manim/first_faulty_release.py FirstFaultyRelease

Design source for the client-side React scene
components/manim/scenes/Dec23AcceptedPoolScenes.tsx (FirstFaultyReleaseScene).
Versions 1..5, versions 4+ are bad. Binary search lo=1, hi=5, mid=lo+(hi-lo)/2
until lo == hi == 4.
"""
from manim import *


class FirstFaultyRelease(Scene):
    def construct(self):
        title = Text("First Faulty Release — binary-search the boundary", font_size=36, weight=BOLD).to_edge(UP, buff=0.45)
        self.play(Write(title), run_time=0.8)

        boxes = VGroup()
        for i, v in enumerate([1, 2, 3, 4, 5]):
            box = RoundedRectangle(corner_radius=0.12, width=1.45, height=0.95, color=GREY_B, fill_opacity=0.08)
            box.move_to([(i - 2) * 1.95, 0.9, 0])
            lab = Text(str(v), font_size=40).move_to(box.get_center())
            boxes.add(VGroup(box, lab))
        self.play(LaggedStart(*[Create(b) for b in boxes], lag_ratio=0.1, run_time=1.1))

        lo_text = Text("lo = 1", font_size=28, color=YELLOW).move_to([-3.2, -0.6, 0])
        hi_text = Text("hi = 5", font_size=28, color=BLUE_B).move_to([3.2, -0.6, 0])
        caption = Text("Test the middle. Bad? Search left. Good? Search right.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(Write(lo_text), Write(hi_text), Write(caption), run_time=0.8)

        steps = [(3, "good", 1, 5), (4, "bad", 1, 4), (4, "bad", 4, 4)]
        for mid_v, verdict, lo, hi in steps:
            idx = mid_v - 1
            color = RED_B if verdict == "bad" else GREEN_B
            self.play(Indicate(boxes[idx], color=color), run_time=0.7)
            caption_new = Text(f"Version {mid_v} is {verdict}. Range is now [{lo}, {hi}].", font_size=26).to_edge(DOWN, buff=0.5)
            self.play(Transform(caption, caption_new), run_time=0.7)
            self.wait(0.3)

        answer = Text("Answer: 4 — lo meets hi at the first bad version", font_size=32, weight=BOLD, color=GREEN_B).next_to(title, DOWN, buff=0.4)
        self.play(boxes[3].animate.set_color(GREEN_B), Write(answer), run_time=0.9)
        self.wait(1.8)
