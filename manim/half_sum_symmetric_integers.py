from manim import *


class HalfSumSymmetricIntegersScene(Scene):
    """Design source for LeetCode #2843 (12.0s client-side recreation)."""

    def construct(self):
        title = Text("Half-Sum Symmetric Integers", font_size=40).to_edge(UP, buff=0.35)
        question = Text("range 1200 to 1230 — compare each pair of halves", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        items = [
            ("1203", "1+2 = 0+3"),
            ("1212", "1+2 = 1+2"),
            ("1221", "1+2 = 2+1"),
            ("1230", "1+2 = 3+0"),
        ]
        cards = VGroup()
        equations = VGroup()
        for number, equation in items:
            box = RoundedRectangle(width=1.75, height=0.95, corner_radius=0.12, color=GREEN, stroke_width=3)
            label = Text(number, font_size=40).move_to(box)
            cards.add(VGroup(box, label))
            equations.add(Text(equation, font_size=30, color=GREEN))
        cards.arrange(RIGHT, buff=0.35).next_to(question, DOWN, buff=0.6)
        for card, equation in zip(cards, equations):
            equation.next_to(card, DOWN, buff=0.3)

        conclusion = Text("each left half sums to 3 — each right half does too", font_size=32).next_to(equations, DOWN, buff=0.75)
        caption_one = Text("Split 1203 into 12 and 03, then compare 1+2 with 0+3.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Odd-length numbers cannot split into equal halves.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Symmetric: 1203, 1212, 1221, 1230", font_size=36, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(card) for card in cards], lag_ratio=0.18), run_time=1.3)
        self.play(LaggedStart(*[FadeIn(eq) for eq in equations], lag_ratio=0.25), FadeIn(caption_one), run_time=1.2)
        self.play(FadeIn(conclusion), run_time=0.8)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.8)
        self.wait(1.2)
