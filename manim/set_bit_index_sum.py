from manim import *


class SetBitIndexSumScene(Scene):
    """Design source for LeetCode #2859 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("Set-Bit Index Sum", font_size=42).to_edge(UP, buff=0.35)
        question = Text("k = 1 — keep indices with exactly one set bit", font_size=30, color=GREY_B).next_to(title, DOWN, buff=0.35)

        cards_data = [
            (0, "0 · 5", False),
            (1, "1 · 10", True),
            (2, "10 · 1", True),
            (3, "11 · 5", False),
            (4, "100 · 2", True),
        ]
        cards = VGroup()
        marks = VGroup()
        for index, detail, take in cards_data:
            color = GREEN if take else GREY_B
            box = RoundedRectangle(width=1.55, height=1.7, corner_radius=0.14, color=color, stroke_width=3 if take else 2)
            label = Text(f"i = {index}", font_size=36, color=color).move_to(box, UP).shift(DOWN * 0.25)
            sub = Text(detail, font_size=27, color=YELLOW if take else GREY_B).move_to(box, DOWN).shift(UP * 0.28)
            cards.add(VGroup(box, label, sub))
            marks.add(Text("✓" if take else "✗", font_size=36, color=GREEN if take else RED))
        cards.arrange(RIGHT, buff=0.28).next_to(question, DOWN, buff=0.55)
        for card, mark in zip(cards, marks):
            mark.next_to(card, UP, buff=0.12)

        note = Text("each card shows index binary · value", font_size=26, color=GREY_B).next_to(cards, DOWN, buff=0.45)
        kept = Text("kept values: 10 + 1 + 2", font_size=34).next_to(note, DOWN, buff=0.3)
        caption_one = Text("Count the 1 bits in the index, not in the value.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Indices 1, 2 and 4 pass, so add 10 + 1 + 2.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Sum = 10 + 1 + 2 = 13", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(card) for card in cards], lag_ratio=0.16), run_time=1.3)
        self.play(FadeIn(note), FadeIn(caption_one), run_time=0.7)
        self.play(FadeIn(marks), FadeIn(kept), run_time=0.9)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.8)
        self.wait(1.2)
