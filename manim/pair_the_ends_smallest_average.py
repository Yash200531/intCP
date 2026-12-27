from manim import *


class PairTheEndsSmallestAverageScene(Scene):
    """Design source for LeetCode #3194 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Pair the Ends, Keep the Smallest Average", font_size=42).to_edge(UP, buff=0.35)
        question = Text("sorted [1,3,4,4,7,8,13,15] — pair the ends inward", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def box_row(values):
            row = VGroup()
            for value in values:
                box = RoundedRectangle(width=1.35, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
                label = Text(str(value), font_size=44).move_to(box)
                row.add(VGroup(box, label))
            return row.arrange(RIGHT, buff=0.3)

        source = box_row([1, 3, 4, 4, 7, 8, 13, 15]).next_to(question, DOWN, buff=0.5)

        verdict = Text("averages 8, 8, 6, 5.5 — smallest at the middle pair", font_size=33, color=GREEN).next_to(source, DOWN, buff=0.4)
        caption_one = Text("After sorting, each round just pairs the two ends.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Keep the smallest average seen on the way in.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 5.5", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(box) for box in source], lag_ratio=0.15), run_time=1.1)
        self.play(FadeIn(verdict), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
