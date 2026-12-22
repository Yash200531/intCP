"""Keep the Common Letters (LeetCode #3545) — walkthrough: keep-common-letters."""
from manim import *

class KeepCommonLetters(Scene):
    def construct(self):
        title = Text("Keep the Common Letters", font_size=38, weight=BOLD).to_edge(UP)
        self.play(Write(title))
        note = Text('s = "yyyzz"; keep at most 1 distinct letter', font_size=30)
        self.play(Write(note))
        y = VGroup(Rectangle(width=2.0, height=2.0, color=BLUE_B), Text("y: 3", font_size=34)).shift(LEFT*1.5)
        z = VGroup(Rectangle(width=2.0, height=1.35, color=YELLOW), Text("z: 2", font_size=34)).shift(RIGHT*1.5)
        self.play(Create(y), Create(z))
        self.play(Indicate(z, color=RED))
        self.play(Transform(z, Text("delete z × 2", font_size=32, color=RED).move_to(z)))
        self.play(Write(Text('Keep "yyy" — 2 deletions', font_size=36, color=GREEN_B).to_edge(DOWN)))
        self.wait()
