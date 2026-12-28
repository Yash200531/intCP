from manim import *


class CoinGameLastMoveScene(Scene):
    """Design source for LeetCode #3222 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Coin Game: Who Makes the Last Move?", font_size=42).to_edge(UP, buff=0.35)
        question = Text("x = 2 (75-coins), y = 7 (10-coins) — target 115", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def box(value):
            b = RoundedRectangle(width=1.35, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=36).move_to(b)
            return VGroup(b, label)

        source = VGroup(*[box(v) for v in [2, 7, 1]]).arrange(RIGHT, buff=0.3).next_to(question, DOWN, buff=0.5)
        verdict = Text("only 1x75 + 4x10 makes 115; turns = min(2, 1) = 1", font_size=33, color=GREEN).next_to(source, DOWN, buff=0.4)
        caption_one = Text("Every turn is forced: one 75 and four 10s.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Odd turns means the first player goes last.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: Alice", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(b) for b in source], lag_ratio=0.15), run_time=1.1)
        self.play(FadeIn(verdict), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
