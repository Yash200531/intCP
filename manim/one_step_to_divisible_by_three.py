from manim import *


class OneStepToDivisibleByThreeScene(Scene):
    """Design source for LeetCode #3190 (11.5s client-side recreation)."""

    def construct(self):
        title = Text("One Step to Divisible by Three", font_size=42).to_edge(UP, buff=0.35)
        question = Text("nums = [1,2,3,4] — only the remainder decides", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def box_row(values):
            row = VGroup()
            for value in values:
                box = RoundedRectangle(width=1.35, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
                label = Text(str(value), font_size=44).move_to(box)
                row.add(VGroup(box, label))
            return row.arrange(RIGHT, buff=0.3)

        source = box_row([1, 2, 3, 4]).next_to(question, DOWN, buff=0.5)

        verdict = Text("rem 1 down, rem 2 up, rem 0 done", font_size=33, color=GREEN).next_to(source, DOWN, buff=0.4)
        caption_one = Text("Remainder 1 steps down, remainder 2 steps up.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Every non-multiple is one short step away.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 3 operations", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(box) for box in source], lag_ratio=0.15), run_time=1.1)
        self.play(FadeIn(verdict), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
