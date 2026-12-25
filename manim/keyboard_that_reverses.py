from manim import *


class KeyboardThatReversesScene(Scene):
    """Design source for LeetCode #2810 (12.0s client-side recreation)."""

    def construct(self):
        title = Text("Keyboard That Reverses", font_size=42).to_edge(UP, buff=0.35)
        question = Text('type "string" — the i key flips the whole screen', font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        screen_box = RoundedRectangle(width=6.4, height=1.25, corner_radius=0.14, color=GREY_B, stroke_width=2).next_to(question, DOWN, buff=0.55)
        screen_text = Text("str", font_size=48).move_to(screen_box)
        flipped_marker = Text("rts", font_size=48, color=GREEN).move_to(screen_box)

        keys = VGroup()
        for key in ["s", "t", "r", "i", "n", "g"]:
            color = YELLOW if key == "i" else GREY_B
            box = RoundedRectangle(width=0.85, height=0.65, corner_radius=0.1, color=color, stroke_width=3 if key == "i" else 2)
            label = Text(key, font_size=36, color=color).move_to(box)
            keys.add(VGroup(box, label))
        keys.arrange(RIGHT, buff=0.18).next_to(screen_box, DOWN, buff=0.5)

        note = Text('i pressed: "str" becomes "rts"', font_size=32, color=YELLOW).next_to(keys, DOWN, buff=0.4)
        caption_one = Text("Replay the keystrokes: i reverses instead of typing.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text('After the flip, n and g append: "rtsng".', font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text('Answer: "rtsng"', font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(FadeIn(VGroup(screen_box, screen_text)), LaggedStart(*[FadeIn(key) for key in keys], lag_ratio=0.12), run_time=1.3)
        self.play(Indicate(keys[3]), FadeTransform(screen_text, flipped_marker), FadeIn(note), FadeIn(caption_one), run_time=1.0)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.8)
        self.wait(1.2)
