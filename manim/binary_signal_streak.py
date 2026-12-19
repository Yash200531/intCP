"""Binary Signal Streak (LeetCode #485) — walkthrough: binary-signal-streak.

Render:  manim -qm --format=mp4 manim/binary_signal_streak.py BinarySignalStreak
"""
from manim import *


class BinarySignalStreak(Scene):
    def construct(self):
        nums = [1, 1, 0, 1, 1, 1]
        title = Text("Binary Signal Streak — longest run of 1s", font_size=36, weight=BOLD).to_edge(UP, buff=0.45)
        self.play(Write(title), run_time=0.8)

        boxes = VGroup()
        for i, n in enumerate(nums):
            box = Square(side_length=0.95, color=GREY_B, fill_opacity=0.08).move_to([(i - 2.5) * 1.3, 0.7, 0])
            lab = Text(str(n), font_size=40, color=GREEN_B if n == 1 else RED_B).move_to(box.get_center())
            boxes.add(VGroup(box, lab))

        current = Text("current streak: 0", font_size=28, color=YELLOW).move_to([-2.6, -1.1, 0])
        best = Text("best so far: 0", font_size=28, color=BLUE_B).move_to([2.6, -1.1, 0])
        caption = Text("A 1 extends the streak. A 0 resets it to zero.", font_size=26).to_edge(DOWN, buff=0.55)
        self.play(LaggedStart(*[Create(b) for b in boxes], lag_ratio=0.12, run_time=1.2))
        self.play(Write(current), Write(best), Write(caption), run_time=0.8)

        streak = 0
        best_so_far = 0
        for i, n in enumerate(nums):
            if n == 1:
                streak += 1
                best_so_far = max(best_so_far, streak)
                new_current = Text(f"current streak: {streak}", font_size=28, color=YELLOW).move_to(current.get_center())
                new_best = Text(f"best so far: {best_so_far}", font_size=28, color=BLUE_B).move_to(best.get_center())
                self.play(
                    Indicate(boxes[i], color=GREEN_B),
                    Transform(current, new_current),
                    Transform(best, new_best),
                    run_time=0.65,
                )
            else:
                streak = 0
                new_current = Text("current streak: 0", font_size=28, color=YELLOW).move_to(current.get_center())
                self.play(
                    Indicate(boxes[i], color=RED_B),
                    Transform(current, new_current),
                    Transform(caption, Text("A 0 breaks the run — streak back to 0, best is kept.", font_size=26).to_edge(DOWN, buff=0.55)),
                    run_time=0.65,
                )
            self.wait(0.35)

        answer = Text("Longest streak = 3", font_size=36, weight=BOLD, color=GREEN_B).next_to(title, DOWN, buff=0.4)
        self.play(
            Transform(caption, Text("One pass, one counter for the streak, one for the best.", font_size=26).to_edge(DOWN, buff=0.55)),
            Write(answer),
            run_time=0.9,
        )
        self.wait(1.8)
