from manim import *


class LongestOneWayRunScene(Scene):
    """Design source for LeetCode #3105 (11.7s client-side recreation)."""

    def construct(self):
        title = Text("Longest One-Way Run", font_size=42).to_edge(UP, buff=0.35)
        question = Text("nums = [1, 4, 3, 3, 2] — only climbs or only falls", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        boxes = VGroup()
        for value in [1, 4, 3, 3, 2]:
            box = RoundedRectangle(width=1.35, height=0.95, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=44).move_to(box)
            boxes.add(VGroup(box, label))
        boxes.arrange(RIGHT, buff=0.3).next_to(question, DOWN, buff=0.55)

        lines = VGroup(
            Text("1 to 4 goes up: increasing run = 2", font_size=32),
            Text("4 to 3 goes down: decreasing run = 2, up resets", font_size=32),
            Text("3 to 3 is equal: both runs restart at 1", font_size=32),
        ).arrange(DOWN, buff=0.22).next_to(boxes, DOWN, buff=0.45)

        verdict = Text("3 to 2 goes down again — best run stays 2", font_size=33, color=GREEN).next_to(lines, DOWN, buff=0.4)
        caption_one = Text("Track the climbing run and the falling run together.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Equal neighbours reset both; the best run seen wins.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 2", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(box) for box in boxes], lag_ratio=0.15), run_time=1.2)
        self.play(FadeIn(lines), FadeIn(caption_one), run_time=0.9)
        self.play(FadeIn(verdict), FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
