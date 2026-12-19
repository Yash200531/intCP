"""Bracket Balance (LeetCode #20) — walkthrough: bracket-balance.

Render:  manim -qm --format=mp4 manim/bracket_balance.py BracketBalance
"""
from manim import *


class BracketBalance(Scene):
    def construct(self):
        s = "({[]})"
        title = Text("Bracket Balance — a stack remembers what to close", font_size=33, weight=BOLD).to_edge(UP, buff=0.45)
        self.play(Write(title), run_time=0.8)

        chars = VGroup()
        for i, ch in enumerate(s):
            t = Text(ch, font_size=52).move_to([(i - 2.5) * 1.15, 1.3, 0])
            if ch in "({[":
                t.set_color(YELLOW)
            chars.add(t)
        self.play(LaggedStart(*[FadeIn(c) for c in chars], lag_ratio=0.15, run_time=1.2))

        stack_label = Text("stack:", font_size=28, color=BLUE_B).move_to([0, 0.1, 0])
        self.play(Write(stack_label), run_time=0.6)
        caption = Text("Open bracket? Push it. Close bracket? It must match the top.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(Write(caption), run_time=0.7)

        stack_boxes = []
        y = -0.55
        # pushes for ( { [
        for i in range(3):
            box = Square(side_length=0.62, color=BLUE_B, fill_opacity=0.15).move_to([0, y, 0])
            lab = Text(s[i], font_size=36, color=YELLOW).move_to(box.get_center())
            entry = VGroup(box, lab)
            stack_boxes.append(entry)
            self.play(FadeIn(entry), Indicate(chars[i], color=YELLOW), run_time=0.7)
            y -= 0.72
            self.wait(0.25)

        # pops for ] } )
        top_y = -0.55
        for j, i in enumerate(range(5, 2, -1)):
            self.play(Indicate(stack_boxes[-1 - j], color=GREEN_B), Indicate(chars[i], color=GREEN_B), run_time=0.7)
            self.play(FadeOut(stack_boxes[-1 - j]), run_time=0.4)
            self.wait(0.2)

        self.play(
            Transform(caption, Text("Every closer matched the top, and the stack is empty. Balanced!", font_size=26, color=GREEN_B).to_edge(DOWN, buff=0.5)),
            run_time=0.8,
        )
        answer = Text("Balanced: True", font_size=36, weight=BOLD, color=GREEN_B).next_to(title, DOWN, buff=0.4)
        self.play(Write(answer), run_time=0.9)
        self.wait(1.8)
