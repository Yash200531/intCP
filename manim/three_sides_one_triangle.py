from manim import *


class ThreeSidesOneTriangleScene(Scene):
    """Design source for LeetCode #3024 (11.6s client-side recreation)."""

    def construct(self):
        title = Text("Three Sides, One Triangle", font_size=42).to_edge(UP, buff=0.35)
        question = Text("sides = [3, 4, 5] — every pair must beat the third side", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        sides = VGroup()
        for value in [3, 4, 5]:
            box = RoundedRectangle(width=1.45, height=0.85, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=44).move_to(box)
            sides.add(VGroup(box, label))
        sides.arrange(RIGHT, buff=0.35).next_to(question, DOWN, buff=0.55)

        checks = VGroup(
            Text("3 + 4 = 7 > 5  ✓", font_size=32),
            Text("3 + 5 = 8 > 4  ✓", font_size=32),
            Text("4 + 5 = 9 > 3  ✓", font_size=32),
        ).arrange(DOWN, buff=0.22).next_to(sides, DOWN, buff=0.45)

        verdict = Text("triangle closes — no two sides are equal", font_size=33, color=GREEN).next_to(checks, DOWN, buff=0.4)
        caption_one = Text("Add each pair of sides and check it beats the remaining side.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("All checks pass and no sides match, so it is scalene.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: scalene", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(side) for side in sides], lag_ratio=0.18), run_time=1.2)
        self.play(FadeIn(checks), FadeIn(caption_one), run_time=0.9)
        self.play(FadeIn(verdict), FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
