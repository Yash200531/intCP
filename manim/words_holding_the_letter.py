from manim import *


class WordsHoldingTheLetterScene(Scene):
    """Design source for LeetCode #2942 (11.5s client-side recreation)."""

    def construct(self):
        title = Text("Words Holding the Letter", font_size=42).to_edge(UP, buff=0.35)
        question = Text('words = ["abc", "bcd", "aaaa", "cbc"]', font_size=30, color=GREY_B).next_to(title, DOWN, buff=0.35)

        x_box = RoundedRectangle(width=1.5, height=0.6, corner_radius=0.12, color=GREY_B, stroke_width=2).to_corner(UL, buff=0.45).shift(DOWN * 0.9)
        x_label = Text('x = "a"', font_size=30).move_to(x_box)

        words = ["abc", "bcd", "aaaa", "cbc"]
        hits = [True, False, True, False]
        cards = VGroup()
        notes = VGroup()
        for index, (word, hit) in enumerate(zip(words, hits)):
            color = GREEN if hit else GREY_B
            box = RoundedRectangle(width=1.75, height=0.95, corner_radius=0.12, color=color, stroke_width=4 if hit else 2)
            label = Text(word, font_size=38, color=color).move_to(box)
            cards.add(VGroup(box, label))
            notes.add(Text(f"index {index} ✓" if hit else f"index {index} — no a", font_size=25, color=color))
        cards.arrange(RIGHT, buff=0.28).next_to(question, DOWN, buff=0.6)
        for card, note in zip(cards, notes):
            note.next_to(card, DOWN, buff=0.16)

        verdict = Text("abc and aaaa hold the letter a", font_size=33, color=GREEN).next_to(notes, DOWN, buff=0.45)
        caption_one = Text("Search each word for x, then record its index.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Only indices 0 and 2 contain the letter.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("Answer: [0, 2]", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), FadeIn(VGroup(x_box, x_label)), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(card) for card in cards], lag_ratio=0.16), run_time=1.3)
        self.play(FadeIn(notes), FadeIn(caption_one), run_time=0.8)
        self.play(FadeIn(verdict), FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.9)
        self.wait(1.2)
