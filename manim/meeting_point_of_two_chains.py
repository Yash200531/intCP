"""Meeting Point of Two Chains (LeetCode #160) — walkthrough: meeting-point-of-two-chains.

Render:  manim -qm --format=mp4 manim/meeting_point_of_two_chains.py MeetingPointChains

Design source for the client-side React scene
components/manim/scenes/Dec23AcceptedPoolScenes.tsx (MeetingPointChainsScene).
Chain A: 4 -> 1 -> 8 -> 4 -> 5 ; chain B: 5 -> 6 -> 1 -> 8 -> 4 -> 5.
Swap each pointer to the other head at the end; both arrive at 8 together.
"""
from manim import *


class MeetingPointChains(Scene):
    def construct(self):
        title = Text("Meeting Point of Two Chains — shared node 8", font_size=36, weight=BOLD).to_edge(UP, buff=0.45)
        self.play(Write(title), run_time=0.8)

        def chain(values, y, color, x0):
            g = VGroup()
            for i, v in enumerate(values):
                box = RoundedRectangle(corner_radius=0.12, width=0.95, height=0.65, color=color, fill_opacity=0.08)
                box.move_to([x0 + i * 1.55, y, 0])
                lab = Text(str(v), font_size=32).move_to(box.get_center())
                g.add(VGroup(box, lab))
            return g

        a = chain([4, 1, 8, 4, 5], 1.2, BLUE_B, -3.4)
        b = chain([5, 6, 1, 8, 4, 5], -0.4, YELLOW, -3.9)
        caption = Text("Two pointers walk their own chains.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(LaggedStart(*[Create(x) for x in a], lag_ratio=0.08, run_time=1.0))
        self.play(LaggedStart(*[Create(x) for x in b], lag_ratio=0.08, run_time=1.0))
        self.play(Write(caption), run_time=0.8)

        caption_new = Text("At the end, swap to the other head. Both reach node 8 together.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(
            Transform(caption, caption_new),
            a[2].animate.set_color(GREEN_B),
            b[3].animate.set_color(GREEN_B),
            run_time=1.0,
        )
        self.wait(0.8)

        answer = Text("Answer: node 8 (the first shared node)", font_size=34, weight=BOLD, color=GREEN_B).next_to(title, DOWN, buff=0.4)
        self.play(Write(answer), run_time=0.9)
        self.wait(1.8)
