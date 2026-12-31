from manim import *


class StarCenterInTwoEdgesScene(Scene):
    """Design source for LeetCode #1791 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Star Center in Two Edges", font_size=42).to_edge(UP, buff=0.35)
        question = Text("edges=[[1,2],[2,3],[4,2]]", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def node(value):
            c = Circle(radius=0.55, color=GREY_B, stroke_width=2)
            label = Text(str(value), font_size=36).move_to(c)
            return VGroup(c, label)

        center = node(2).move_to(DOWN * 0.3)
        leaves = VGroup(node(1), node(3), node(4)).arrange(RIGHT, buff=1.4).next_to(center, UP, buff=1.2)
        edges = VGroup(*[Line(center.get_center(), leaf.get_center(), color=GREY_B, stroke_width=2) for leaf in leaves])
        verdict = Text("edges [1,2] and [2,3] share only node 2", font_size=33, color=GREEN).next_to(edges, DOWN, buff=0.5)
        caption_one = Text("The center is in every edge.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Two edges are enough — ignore the rest.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: 2", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(FadeIn(edges), FadeIn(center), *FadeIn(leaves), run_time=1.1)
        self.play(FadeIn(verdict), FadeIn(caption_one), run_time=1.1)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
