from manim import *


class LightsToCoverTheRoadScene(Scene):
    """Design source for LeetCode #3964 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Lights to Cover the Road", font_size=42).to_edge(UP, buff=0.35)
        question = Text("lights=[0,0,0,2,0] — bulb at 3 lights 1 to 4", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def box(value):
            b = RoundedRectangle(width=1.35, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=36).move_to(b)
            return VGroup(b, label)

        source = VGroup(*[box(v) for v in [0, 0, 0, 2, 0]]).arrange(RIGHT, buff=0.3).next_to(question, DOWN, buff=0.5)
        verdict = Text("one bulb at 1 covers the dark gap", font_size=33, color=GREEN).next_to(source, DOWN, buff=0.4)
        caption_one = Text("Mark the light that already exists first.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Cover the first dark spot, farthest right.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 1", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(b) for b in source], lag_ratio=0.15), run_time=1.1)
        self.play(FadeIn(verdict), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
