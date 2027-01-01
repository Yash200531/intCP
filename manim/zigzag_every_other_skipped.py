from manim import *


class ZigzagEveryOtherSkippedScene(Scene):
    """Design source for LeetCode #3417 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Zigzag, Every Other Skipped", font_size=42).to_edge(UP, buff=0.35)
        question = Text("grid=[[1,2,3],[4,5,6],[7,8,9]]", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def box(value, width=1.35):
            b = RoundedRectangle(width=width, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=36).move_to(b)
            return VGroup(b, label)

        rows = VGroup(*[VGroup(*[box(v, 1.1) for v in row]).arrange(RIGHT, buff=0.25) for row in [[1, 2, 3], [4, 5, 6], [7, 8, 9]]]).arrange(DOWN, buff=0.25)
        source = rows.next_to(question, DOWN, buff=0.5)

        verdict = Text("keep 1, 3, 5, 7, 9 - the toggle never resets", font_size=33, color=GREEN).next_to(source, DOWN, buff=0.4)
        caption_one = Text("Take, skip, take across the whole walk.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Resetting per row breaks odd widths.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: [1,3,5,7,9]", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(FadeIn(source), run_time=1.1)
        self.play(FadeIn(verdict), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
