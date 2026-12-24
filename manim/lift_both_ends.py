from manim import *


class LiftBothEndsScene(Scene):
    """Design source for LeetCode #2769 (11.6s client-side recreation)."""

    def construct(self):
        title = Text("Lift Both Ends", font_size=42).to_edge(UP, buff=0.35)
        question = Text("one operation, t = 1: x down, num up", font_size=30, color=GREY_B).next_to(title, DOWN, buff=0.35)

        x_before = Text("x = 6", font_size=42).move_to(LEFT * 3.4 + DOWN * 0.35)
        num_before = Text("num = 4", font_size=40).move_to(RIGHT * 3.4 + DOWN * 0.35)
        x_after = Text("x = 5", font_size=42, color=GREEN).move_to(x_before)
        num_after = Text("num = 5", font_size=40, color=GREEN).move_to(num_before)
        meet = Text("meet = 5", font_size=42, color=GREEN).move_to(DOWN * 0.35)
        formula = Text("answer = num + 2t", font_size=36).next_to(meet, DOWN, buff=0.85)
        examples = Text("4 + 2·1 = 6 · and 3 + 2·2 = 7", font_size=32, color=YELLOW).next_to(formula, DOWN, buff=0.35)
        caption_one = Text("Decrease x while increasing num: the gap closes by 2 per operation.", font_size=26).to_edge(DOWN, buff=0.3)
        caption_two = Text("Use every operation, so starting x = num + 2t.", font_size=27).to_edge(DOWN, buff=0.3)
        answer = Text("Maximum achievable x: 6", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(FadeIn(x_before), FadeIn(num_before), FadeIn(formula), FadeIn(caption_one), run_time=0.9)
        self.play(Transform(x_before, x_after), Transform(num_before, num_after), run_time=0.9)
        self.play(FadeIn(meet), FadeIn(examples), run_time=0.8)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.8)
        self.wait(1.2)
