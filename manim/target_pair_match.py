"""Target Pair Match (LeetCode #1, Two Sum) — walkthrough: target-pair-match.

Render:  manim -qm --format=mp4 manim/target_pair_match.py TargetPairMatch
"""
from manim import *


class TargetPairMatch(Scene):
    def construct(self):
        nums = [2, 7, 11, 15]
        target = 9
        title = Text("Target Pair Match", font_size=38, weight=BOLD).to_edge(UP, buff=0.45)
        self.play(Write(title), run_time=0.8)

        boxes = VGroup()
        for i, n in enumerate(nums):
            box = Square(side_length=0.95, color=GREY_B, fill_opacity=0.08).move_to([(i - 1.5) * 1.35, 0.9, 0])
            lab = Text(str(n), font_size=40).move_to(box.get_center())
            idx = Text(f"[{i}]", font_size=24, color=GREY_B).next_to(box, DOWN, buff=0.18)
            boxes.add(VGroup(box, lab, idx))
        self.play(LaggedStart(*[Create(b) for b in boxes], lag_ratio=0.2, run_time=1.2))

        seen_text = Text("seen so far:  { }", font_size=28, color=YELLOW).move_to([-3.2, -1.2, 0])
        caption = Text("9 - 2 = 7. Is 7 already seen? No — remember 2.", font_size=26).to_edge(DOWN, buff=0.55)
        self.play(Write(seen_text), Write(caption), run_time=0.8)
        self.play(Indicate(boxes[0], color=YELLOW), run_time=0.8)
        self.wait(0.8)

        new_seen = Text("seen so far:  { 2 -> [0] }", font_size=28, color=YELLOW).move_to(seen_text.get_center())
        self.play(Transform(seen_text, new_seen), run_time=0.7)

        self.play(
            Transform(caption, Text("Next number is 7. 9 - 7 = 2. Is 2 seen? YES — at [0]!", font_size=26, color=GREEN_B).to_edge(DOWN, buff=0.55)),
            Indicate(boxes[1], color=GREEN_B),
            run_time=0.9,
        )
        self.wait(0.8)
        self.play(
            boxes[0].animate.set_color(GREEN_B),
            boxes[1].animate.set_color(GREEN_B),
            Indicate(boxes[0], color=GREEN_B),
            Indicate(boxes[1], color=GREEN_B),
            run_time=1.0,
        )
        answer = Text("Answer: [0, 1]   because   2 + 7 = 9", font_size=34, weight=BOLD, color=GREEN_B).next_to(title, DOWN, buff=0.4)
        self.play(Write(answer), run_time=0.9)
        self.wait(1.8)
