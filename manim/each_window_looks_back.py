from manim import *


class EachWindowLooksBackScene(Scene):
    """Design source for Each Window Looks Back (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Each Window Looks Back", font_size=42).to_edge(UP, buff=0.35)
        question = Text("nums=[2,3,1] windows 2,5,4", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def box(value, width=1.35):
            b = RoundedRectangle(width=width, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=34).move_to(b)
            return VGroup(b, label)

        source = VGroup(*[box(v) for v in ['3', '1', '2']]).arrange(RIGHT, buff=0.3).next_to(question, DOWN, buff=0.5)

        verdict_mob = Text("windows sum 2 + 5 + 4", font_size=33, color=GREEN).next_to(source, DOWN, buff=0.4)
        caption_one = Text("Each value decides how far back its window reaches.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Prefix sums make every window one subtraction.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 11", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(b) for b in source], lag_ratio=0.15), run_time=1.1)
        self.play(FadeIn(verdict_mob), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
