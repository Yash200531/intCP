from manim import *


class FourButtonsLightsScene(Scene):
    """Design source for LeetCode #672 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Four Buttons, How Many Lights?", font_size=40).to_edge(UP, buff=0.35)
        question = Text("n = 3, presses = 1 — all bulbs start on", font_size=30, color=GREY_B).next_to(title, DOWN, buff=0.35)

        bulbs = VGroup()
        for number in [1, 2, 3]:
            box = RoundedRectangle(width=1.3, height=0.95, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(number), font_size=44).move_to(box)
            bulbs.add(VGroup(box, label))
        bulbs.arrange(RIGHT, buff=0.3).next_to(question, DOWN, buff=0.55)

        patterns = VGroup(
            Text("button 1: off off off", font_size=31),
            Text("button 2: on off on", font_size=31),
            Text("button 3: off on off", font_size=31),
            Text("button 4: off on on", font_size=31, color=GREEN),
        ).arrange(DOWN, buff=0.2).next_to(bulbs, DOWN, buff=0.45)

        caption_one = Text("Pressing one button once gives one pattern per button.", font_size=26).to_edge(DOWN, buff=0.35)
        caption_two = Text("All four patterns differ, so the answer is 4.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("4 different patterns", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(bulb) for bulb in bulbs], lag_ratio=0.16), run_time=1.1)
        self.play(LaggedStart(*[FadeIn(pattern) for pattern in patterns], lag_ratio=0.22), FadeIn(caption_one), run_time=1.6)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
