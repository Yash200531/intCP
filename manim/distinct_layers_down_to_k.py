from manim import *


class DistinctLayersDownToKScene(Scene):
    """Design source for LeetCode #3375 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Distinct Layers Down to K", font_size=42).to_edge(UP, buff=0.35)
        question = Text("nums=[5,2,5,4,5], k=2", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def box(value):
            b = RoundedRectangle(width=1.35, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=36).move_to(b)
            return VGroup(b, label)

        source = VGroup(*[box(v) for v in [5, 2, 5, 4, 5]]).arrange(RIGHT, buff=0.3).next_to(question, DOWN, buff=0.5)
        verdict = Text("distinct above k: 5 and 4 — two layers", font_size=33, color=GREEN).next_to(source, DOWN, buff=0.4)
        caption_one = Text("One operation peels one distinct layer.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Below k? Impossible. Above k? Count distinct.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 2", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(b) for b in source], lag_ratio=0.15), run_time=1.1)
        self.play(FadeIn(verdict), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
