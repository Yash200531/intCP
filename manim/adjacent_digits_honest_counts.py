from manim import *


class AdjacentDigitsHonestCountsScene(Scene):
    """Design source for Adjacent Digits Honest Counts (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Adjacent Digits Honest Counts", font_size=42).to_edge(UP, buff=0.35)
        question = Text("s=2523533 first valid pair", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def box(value, width=1.35):
            b = RoundedRectangle(width=width, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=34).move_to(b)
            return VGroup(b, label)

        source = VGroup(*[box(v) for v in ['2', '5', '2', '3']]).arrange(RIGHT, buff=0.3).next_to(question, DOWN, buff=0.5)

        verdict_mob = Text("honest 2 and 3 meet at 23", font_size=33, color=GREEN).next_to(source, DOWN, buff=0.4)
        caption_one = Text("Count globally, then scan locally.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Different digits, each count equals its value.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 23", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(b) for b in source], lag_ratio=0.15), run_time=1.1)
        self.play(FadeIn(verdict_mob), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
