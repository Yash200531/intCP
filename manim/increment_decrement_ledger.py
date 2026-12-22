"""Increment-Decrement Ledger (LeetCode #2011) — walkthrough: increment-decrement-ledger."""
from manim import *

class IncrementDecrementLedger(Scene):
    def construct(self):
        title = Text("Increment-Decrement Ledger", font_size=38, weight=BOLD).to_edge(UP)
        self.play(Write(title))
        value = 0
        label = Text("X = 0", font_size=42, color=YELLOW)
        self.play(Write(label))
        for operation, change in [("--X", -1), ("X++", 1), ("X++", 1)]:
            card = RoundedRectangle(color=BLUE_B, width=3, height=1).shift(UP*0.8)
            token = Text(operation, font_size=38).move_to(card)
            self.play(Create(card), Write(token), run_time=0.5)
            value += change
            new_label = Text(f"X = {value}", font_size=42, color=YELLOW).move_to(label)
            self.play(Transform(label, new_label), Indicate(token, color=GREEN_B if change > 0 else RED))
            self.wait(0.25)
            self.remove(card, token)
        self.play(Write(Text("Final value: 1", font_size=38, color=GREEN_B).to_edge(DOWN)))
        self.wait()
