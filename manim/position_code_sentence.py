"""Position-Code Sentence (LeetCode #1859) — walkthrough: position-code-sentence."""
from manim import *

class PositionCodeSentence(Scene):
    def construct(self):
        title = Text("Position-Code Sentence", font_size=38, weight=BOLD).to_edge(UP)
        self.play(Write(title))
        source = ["is2", "sentence4", "This1", "a3"]
        cards = VGroup(*[Text(word, font_size=30) for word in source]).arrange(RIGHT, buff=0.4)
        self.play(Write(cards))
        slots = VGroup(*[Square(side_length=1.3, color=BLUE_B) for _ in range(4)]).arrange(RIGHT, buff=0.3).shift(DOWN*0.7)
        self.play(Create(slots))
        for word, position in [("is", 2), ("sentence", 4), ("This", 1), ("a", 3)]:
            self.play(Write(Text(word, font_size=24, color=GREEN_B).move_to(slots[position-1])))
        answer = Text("This is a sentence", font_size=34, color=YELLOW).to_edge(DOWN)
        self.play(Write(answer))
        self.wait()
