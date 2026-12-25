from manim import *


class DoubleAndMissingNumberScene(Scene):
    """Design source for LeetCode #2965 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Double and Missing Number", font_size=42).to_edge(UP, buff=0.35)
        question = Text("grid = [[1, 3], [2, 2]] — one value twice, one missing", font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        values = [[1, 3], [2, 2]]
        grid = VGroup()
        repeat_box = None
        for row_values in values:
            row = VGroup()
            for value in row_values:
                is_repeat = value == 2 and repeat_box is not None
                box = RoundedRectangle(width=1.35, height=0.95, corner_radius=0.12, color=GREEN if is_repeat else GREY_B, stroke_width=4 if is_repeat else 2)
                label = Text(str(value), font_size=44, color=GREEN if is_repeat else WHITE).move_to(box)
                cell = VGroup(box, label)
                if value == 2 and repeat_box is None:
                    repeat_box = cell
                elif is_repeat:
                    repeat_box = cell
                row.add(cell)
            grid.add(row.arrange(RIGHT, buff=0.25))
        grid.arrange(DOWN, buff=0.25).next_to(question, DOWN, buff=0.5)

        repeated = Text("second 2 was already marked — repeated = 2", font_size=31, color=GREEN).next_to(grid, DOWN, buff=0.4)
        missing = Text("4 was never marked — missing = 4", font_size=31, color=YELLOW).next_to(repeated, DOWN, buff=0.22)
        caption_one = Text("Mark each value as seen while scanning the grid.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("The double is repeated, the unmarked one is missing.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("[repeated, missing] = [2, 4]", font_size=36, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*grid.submobjects, lag_ratio=0.16), run_time=1.3)
        self.play(FadeIn(repeated), FadeIn(caption_one), run_time=0.8)
        self.play(FadeIn(missing), FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
