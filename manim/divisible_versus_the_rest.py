from manim import *


class DivisibleVersusTheRestScene(Scene):
    """Design source for LeetCode #2894 (11.6s client-side recreation)."""

    def construct(self):
        title = Text("Divisible Versus the Rest", font_size=42).to_edge(UP, buff=0.35)
        question = Text("n = 10, m = 3 — split 1 to 10 by divisibility", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        boxes = VGroup()
        for value, sub in [("55", "total 1 to 10"), ("18", "3 + 6 + 9"), ("37", "the rest")]:
            box = RoundedRectangle(width=2.2, height=1.05, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(value, font_size=44).move_to(box.get_center() + UP * 0.18)
            small = Text(sub, font_size=24, color=GREY_B).move_to(box.get_center() + DOWN * 0.3)
            boxes.add(VGroup(box, label, small))
        boxes.arrange(RIGHT, buff=0.35).next_to(question, DOWN, buff=0.55)

        lines = VGroup(
            Text("k = 10 / 3 = 3 multiples fit: 3, 6, 9", font_size=32),
            Text("divisible = 3 x (1 + 2 + 3) = 18", font_size=32),
            Text("rest = 55 - 18 = 37", font_size=32),
        ).arrange(DOWN, buff=0.22).next_to(boxes, DOWN, buff=0.45)

        verdict = Text("not-divisible minus divisible: 37 - 18 = 19", font_size=33, color=GREEN).next_to(lines, DOWN, buff=0.4)
        caption_one = Text("Two triangular sums: the total, and the multiples.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("The rest minus the multiples is the answer.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 37 - 18 = 19", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(box) for box in boxes], lag_ratio=0.18), run_time=1.2)
        self.play(FadeIn(lines), FadeIn(caption_one), run_time=0.9)
        self.play(FadeIn(verdict), FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
