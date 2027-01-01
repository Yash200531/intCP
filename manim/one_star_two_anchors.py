from manim import *


class OneStarTwoAnchorsScene(Scene):
    """Design source for LeetCode #3407 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("One Star, Two Anchors", font_size=42).to_edge(UP, buff=0.35)
        question = Text('s="leetcode", p="ee*e"', font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def box(value, width=1.35):
            b = RoundedRectangle(width=width, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=36).move_to(b)
            return VGroup(b, label)

        source = VGroup(box("ee", 1.6), box("* = tcod", 2.2), box("e", 1.6)).arrange(RIGHT, buff=0.3).next_to(question, DOWN, buff=0.5)

        verdict = Text("ee at index 1, e from index 3 - substring matches", font_size=33, color=GREEN).next_to(source, DOWN, buff=0.4)
        caption_one = Text("One star: two fixed anchors.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Right anchor starts after the left one ends.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: true", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(FadeIn(source), run_time=1.1)
        self.play(FadeIn(verdict), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
