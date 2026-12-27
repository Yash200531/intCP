from manim import *


class GoodPairsAcrossTwoArraysScene(Scene):
    """Design source for LeetCode #3162 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Good Pairs Across Two Arrays", font_size=42).to_edge(UP, buff=0.35)
        question = Text("nums1 = [1,3,4], nums2 = [1,3,4], k = 1", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def box_row(values):
            row = VGroup()
            for value in values:
                box = RoundedRectangle(width=1.35, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
                label = Text(str(value), font_size=44).move_to(box)
                row.add(VGroup(box, label))
            return row.arrange(RIGHT, buff=0.3)

        source = box_row([1, 3, 4]).next_to(question, DOWN, buff=0.5)

        verdict = Text("divisible counts 1, 2, 2 — total 5", font_size=33, color=GREEN).next_to(source, DOWN, buff=0.4)
        caption_one = Text("Test every pair against nums2 times k.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Small arrays: checking all pairs is the plan.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 5 good pairs", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(box) for box in source], lag_ratio=0.15), run_time=1.1)
        self.play(FadeIn(verdict), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
