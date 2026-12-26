from manim import *


class MostFrequentWinnersScene(Scene):
    """Design source for LeetCode #3005 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Most-Frequent Winners", font_size=42).to_edge(UP, buff=0.35)
        question = Text("nums = [1, 2, 2, 3, 1, 4] — count every value first", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        boxes = VGroup()
        for value in [1, 2, 2, 3, 1, 4]:
            box = RoundedRectangle(width=1.35, height=0.95, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=44).move_to(box)
            boxes.add(VGroup(box, label))
        boxes.arrange(RIGHT, buff=0.3).next_to(question, DOWN, buff=0.55)

        lines = VGroup(
            Text("frequencies: 1 x2, 2 x2, 3 x1, 4 x1", font_size=32),
            Text("maximum frequency = 2", font_size=32),
        ).arrange(DOWN, buff=0.22).next_to(boxes, DOWN, buff=0.45)

        verdict = Text("winners 1 and 2 both sit on the peak: add 2 + 2", font_size=33, color=GREEN).next_to(lines, DOWN, buff=0.4)
        caption_one = Text("The peak wins, and every tie at the peak counts.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Add the frequencies of all the winning values.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 2 + 2 = 4", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(box) for box in boxes], lag_ratio=0.15), run_time=1.2)
        self.play(FadeIn(lines), FadeIn(caption_one), run_time=0.9)
        self.play(FadeIn(verdict), FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
