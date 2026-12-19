"""Linked List Cycle (LeetCode #141) — walkthrough: linked-list-cycle.

Render:  manim -qm --format=mp4 manim/linked_list_cycle.py LinkedListCycle
"""
from manim import *


class LinkedListCycle(Scene):
    def construct(self):
        values = [1, 2, 3, 4, 5]
        positions = [[-4.2 + i * 2.1, 0.9, 0] for i in range(5)]

        title = Text("Linked List Cycle — slow runner vs fast runner", font_size=34, weight=BOLD).to_edge(UP, buff=0.45)
        self.play(Write(title), run_time=0.8)

        nodes = VGroup()
        for pos, v in zip(positions, values):
            circle = Circle(radius=0.42, color=WHITE, fill_opacity=0.08).move_to(pos)
            lab = Text(str(v), font_size=36).move_to(pos)
            nodes.add(VGroup(circle, lab))

        arrows = VGroup()
        for i in range(4):
            arrows.add(Arrow(nodes[i].get_right(), nodes[i + 1].get_left(), buff=0.12, color=GREY_B, stroke_width=5))
        # loop-back arrow from node 5 (index 4) under the row to node 3 (index 2)
        loop_arrow = CurvedArrow(nodes[4].get_bottom(), nodes[2].get_bottom(), angle=-1.9, color=RED_B, stroke_width=5)

        self.play(LaggedStart(*[Create(n) for n in nodes], lag_ratio=0.15, run_time=1.2))
        self.play(LaggedStart(*[Create(a) for a in arrows], lag_ratio=0.15, run_time=1.0))
        self.play(Create(loop_arrow), run_time=0.9)

        caption = Text("This list loops. A hash set would work — but can we use no extra memory?", font_size=25).to_edge(DOWN, buff=0.5)
        self.play(Write(caption), run_time=0.8)
        self.wait(1.0)

        # rings that travel around the nodes
        def ring_at(idx, color, radius=0.55):
            return Circle(radius=radius, color=color, stroke_width=6).move_to(positions[idx])

        slow_label = Text("slow (+1)", font_size=24, color=BLUE_B).move_to([-5.6, 2.2, 0])
        fast_label = Text("fast (+2)", font_size=24, color=RED_B).move_to([-5.6, 1.7, 0])
        slow_ring = ring_at(0, BLUE_B)
        fast_ring = ring_at(0, RED_B, radius=0.66)
        self.play(Write(slow_label), Write(fast_label), Create(slow_ring), Create(fast_ring), run_time=0.8)

        # walk positions on the cycle: index -> node index (0..4), loop back to 2
        def pos(i):
            return i if i < 3 else 2 + (i - 2) % 3

        steps = [(pos(k), pos(2 * k)) for k in range(1, 4)]  # meets on step 3
        for s_idx, f_idx in steps:
            self.play(
                slow_ring.animate.move_to(positions[s_idx]),
                fast_ring.animate.move_to(positions[f_idx]),
                run_time=0.9,
            )
            self.wait(0.4)

        self.play(
            Transform(caption, Text("They met inside the loop — fast lapped slow. There IS a cycle!", font_size=26, color=GREEN_B).to_edge(DOWN, buff=0.5)),
            Indicate(slow_ring, color=GREEN_B),
            Indicate(fast_ring, color=GREEN_B),
            run_time=1.0,
        )
        answer = Text("Meeting point = proof of a cycle", font_size=34, weight=BOLD, color=GREEN_B).next_to(title, DOWN, buff=0.4)
        self.play(Write(answer), run_time=0.9)
        self.wait(1.8)
