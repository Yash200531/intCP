from manim import *


class OddTailOnesFirstScene(Scene):
    """Design source for LeetCode #2864 (11.6s client-side recreation)."""

    def construct(self):
        title = Text("Odd Tail, Ones First", font_size=42).to_edge(UP, buff=0.35)
        question = Text('s = "0101" — one 1 must end the number', font_size=29, color=GREY_B).next_to(title, DOWN, buff=0.35)

        def bit_row(bits):
            row = VGroup()
            for bit in bits:
                box = RoundedRectangle(width=1.35, height=0.9, corner_radius=0.12, color=GREY_B, stroke_width=2)
                label = Text(bit, font_size=44).move_to(box)
                row.add(VGroup(box, label))
            return row.arrange(RIGHT, buff=0.3)

        source = bit_row([0, 1, 0, 1]).next_to(question, DOWN, buff=0.5)
        result = bit_row([1, 0, 0, 1]).next_to(source, DOWN, buff=0.45)

        verdict = Text("spare 1s first, zeros middle, saved 1 last", font_size=33, color=GREEN).next_to(result, DOWN, buff=0.4)
        caption_one = Text("Odd needs a final 1; largest puts the spare 1s first.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Front the spare 1s, then zeros, then the saved tail 1.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text('Answer: "1001"', font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(box) for box in source], lag_ratio=0.15), run_time=1.1)
        self.play(LaggedStart(*[FadeIn(box) for box in result], lag_ratio=0.15), FadeIn(caption_one), run_time=1.1)
        self.play(FadeIn(verdict), FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
