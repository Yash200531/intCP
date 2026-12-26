from manim import *


class KeepThatPairSumScene(Scene):
    """Design source for LeetCode #3038 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Keep That Pair Sum", font_size=42).to_edge(UP, buff=0.35)
        question = Text("nums = [3, 2, 1, 4, 5] — delete the front two each time", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        boxes = VGroup()
        for value in [3, 2, 1, 4, 5]:
            box = RoundedRectangle(width=1.35, height=0.95, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=44).move_to(box)
            boxes.add(VGroup(box, label))
        boxes.arrange(RIGHT, buff=0.3).next_to(question, DOWN, buff=0.55)

        lines = VGroup(
            Text("3 + 2 = 5, so the score to match is 5", font_size=32),
            Text("1 + 4 = 5 — same score, operations = 2", font_size=32),
        ).arrange(DOWN, buff=0.22).next_to(boxes, DOWN, buff=0.45)

        verdict = Text("only [5] remains — no pair is left to delete", font_size=33, color=GREEN).next_to(lines, DOWN, buff=0.4)
        caption_one = Text("The first pair sum is the score every pair must match.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Both front pairs match, then the array runs out.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 2 operations", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(box) for box in boxes], lag_ratio=0.15), run_time=1.2)
        self.play(FadeIn(lines), FadeIn(caption_one), run_time=0.9)
        self.play(FadeIn(verdict), FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
