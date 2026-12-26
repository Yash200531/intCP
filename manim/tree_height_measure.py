"""Tree Height Measure (LeetCode #104) — walkthrough: tree-height-measure.

Render:  manim -qm --format=mp4 manim/tree_height_measure.py TreeHeightMeasure
"""
from manim import *


class TreeHeightMeasure(Scene):
    def construct(self):
        # value -> (position, height-from-leaves in edges)
        nodes_data = {
            1: ([0, 1.95, 0], 3),
            2: ([-2.6, 0.55, 0], 2),
            3: ([2.6, 0.55, 0], 0),
            4: ([-3.8, -0.8, 0], 0),
            5: ([-1.4, -0.8, 0], 1),
            6: ([-1.4, -2.0, 0], 0),
        }
        edges = [(1, 2), (1, 3), (2, 4), (2, 5), (5, 6)]

        title = Text("Tree Height Measure — longest root-to-leaf path", font_size=34, weight=BOLD).to_edge(UP, buff=0.45)
        self.play(Write(title), run_time=0.8)

        nodes = {}
        node_group = VGroup()
        for v, (pos, _h) in nodes_data.items():
            c = Circle(radius=0.4, color=WHITE, fill_opacity=0.1).move_to(pos)
            lab = Text(str(v), font_size=34).move_to(pos)
            g = VGroup(c, lab)
            nodes[v] = g
            node_group.add(g)

        lines = VGroup()
        for a, b in edges:
            lines.add(Line(nodes[a].get_center(), nodes[b].get_center(), color=GREY_B, stroke_width=4))

        self.play(LaggedStart(*[Create(n) for n in node_group], lag_ratio=0.12, run_time=1.0))
        self.play(LaggedStart(*[Create(l) for l in lines], lag_ratio=0.15, run_time=1.0))

        caption = Text("Leaves have height 0. A parent is 1 + the taller child.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(Write(caption), run_time=0.8)

        # leaves first
        for leaf in (4, 3, 6):
            tag = Text("0", font_size=24, color=YELLOW).next_to(nodes[leaf], DOWN, buff=0.14)
            self.play(Indicate(nodes[leaf], color=YELLOW), Write(tag), run_time=0.55)

        # node 5: 1 + max(0, 0) = 1
        tag5 = Text("1 + max(0, 0) = 1", font_size=24, color=GREEN_B).next_to(nodes[5], RIGHT, buff=0.55)
        self.play(Indicate(nodes[6], color=GREEN_B), Write(tag5), run_time=0.8)
        self.wait(0.4)

        # node 2: 1 + max(0, 1) = 2
        tag2 = Text("1 + max(0, 1) = 2", font_size=24, color=GREEN_B).next_to(nodes[2], LEFT, buff=0.55)
        self.play(Indicate(nodes[5], color=GREEN_B), Indicate(nodes[4], color=YELLOW), Write(tag2), nodes[2].animate.set_color(GREEN_B), run_time=0.9)
        self.wait(0.4)

        # highlight tallest path 1 -> 2 -> 5 -> 6
        path_lines = VGroup(
            Line(nodes[1].get_center(), nodes[2].get_center(), color=GREEN_B, stroke_width=8),
            Line(nodes[2].get_center(), nodes[5].get_center(), color=GREEN_B, stroke_width=8),
            Line(nodes[5].get_center(), nodes[6].get_center(), color=GREEN_B, stroke_width=8),
        )
        self.play(Create(path_lines), run_time=1.0)
        self.play(
            Transform(caption, Text("Root height = 1 + max(2, 0) = 3 edges. That is the answer.", font_size=26, color=GREEN_B).to_edge(DOWN, buff=0.5)),
            run_time=0.7,
        )
        answer = Text("Tree height = 3", font_size=36, weight=BOLD, color=GREEN_B).next_to(title, DOWN, buff=0.35)
        self.play(Write(answer), run_time=0.9)
        self.wait(1.8)
