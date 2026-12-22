"""Crossed Diagonal Total (LeetCode #1572) — walkthrough: crossed-diagonal-total."""
from manim import *

class CrossedDiagonalTotal(Scene):
    def construct(self):
        grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
        title = Text("Crossed Diagonal Total", font_size=38, weight=BOLD).to_edge(UP)
        self.play(Write(title))
        cells = VGroup()
        for r, row in enumerate(grid):
            for c, value in enumerate(row):
                box = Square(side_length=0.8, color=BLUE_B if r == c or c == 2-r else GREY_B)
                box.move_to([(c-1)*0.9, (1-r)*0.9, 0])
                cells.add(VGroup(box, Text(str(value), font_size=30).move_to(box)))
        self.play(LaggedStart(*[Create(cell) for cell in cells], lag_ratio=0.04))
        self.play(Indicate(VGroup(cells[0], cells[2]), color=GREEN_B))
        self.play(Indicate(VGroup(cells[4]), color=YELLOW))
        self.play(Indicate(VGroup(cells[6], cells[8]), color=GREEN_B))
        self.play(Write(Text("1 + 3 + 5 + 7 + 9 = 25", font_size=34, color=GREEN_B).to_edge(DOWN)))
        self.wait()
