from manim import *


class TallestOddSmallestEvenScene(Scene):
    """Design source for Tallest Odd Smallest Even (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Tallest Odd Smallest Even", font_size=42).to_edge(UP, buff=0.35)
        question = Text("s=aaaaabbc counts a5 b2 c1", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def box(value, width=1.35):
            b = RoundedRectangle(width=width, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=34).move_to(b)
            return VGroup(b, label)

        source = VGroup(*[box(v) for v in ['a=5', 'b=2', 'c=1']]).arrange(RIGHT, buff=0.3).next_to(question, DOWN, buff=0.5)

        verdict_mob = Text("max odd 5 minus min even 2", font_size=33, color=GREEN).next_to(source, DOWN, buff=0.4)
        caption_one = Text("Biggest odd minus smallest even.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Absent letters never enter either race.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 3", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(b) for b in source], lag_ratio=0.15), run_time=1.1)
        self.play(FadeIn(verdict_mob), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
