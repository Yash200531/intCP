from manim import *


class TargetHoursTallyScene(Scene):
    """Design source for LeetCode #2798 (11.5s client-side recreation)."""

    def construct(self):
        title = Text("Target Hours Tally", font_size=42).to_edge(UP, buff=0.35)
        target = Text("target = 2", font_size=32).to_corner(UR, buff=0.55)

        hours = [0, 1, 2, 3, 4]
        boxes = VGroup()
        for hour in hours:
            color = GREEN if hour >= 2 else GREY_B
            box = Square(side_length=0.95, color=color, stroke_width=3 if hour >= 2 else 2)
            label = Text(str(hour), font_size=42, color=color).move_to(box)
            boxes.add(VGroup(box, label))
        boxes.arrange(RIGHT, buff=0.28).next_to(title, DOWN, buff=1.15)

        marks = VGroup(*[
            Text("✓" if hour >= 2 else "✗", font_size=38, color=GREEN if hour >= 2 else RED).next_to(box, UP, buff=0.12)
            for hour, box in zip(hours, boxes)
        ])
        count = Text("count = 3", font_size=40).next_to(boxes, DOWN, buff=0.85)
        note = Text("at least the target counts — equality is enough", font_size=28, color=GREY_B).next_to(count, DOWN, buff=0.3)
        caption_one = Text("Scan once and count every value that reaches the target.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Hours 2, 3 and 4 pass, so the tally is 3.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Employees who met target: 3", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(target), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(box) for box in boxes], lag_ratio=0.15), run_time=1.2)
        self.play(FadeIn(marks), FadeIn(count), FadeIn(note), FadeIn(caption_one), run_time=0.9)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.8)
        self.wait(1.2)
