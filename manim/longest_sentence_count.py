"""Longest Sentence Count (LeetCode #2114) — walkthrough: longest-sentence-count."""
from manim import *

class LongestSentenceCount(Scene):
    def construct(self):
        title = Text("Longest Sentence Count", font_size=38, weight=BOLD).to_edge(UP)
        self.play(Write(title))
        rows = [("alice and bob love leetcode", 4, 5), ("i think so too", 3, 4), ("this is great thanks very much", 5, 6)]
        group = VGroup()
        for sentence, spaces, words in rows:
            line = Text(sentence, font_size=25).to_edge(LEFT).shift(UP*(1-len(group)*0.8))
            count = Text(f"{spaces} spaces + 1 = {words}", font_size=24, color=BLUE_B).to_edge(RIGHT).shift(UP*(1-len(group)*0.8))
            group.add(VGroup(line, count))
        self.play(LaggedStart(*[FadeIn(row) for row in group], lag_ratio=0.2))
        self.play(Indicate(group[2], color=GREEN_B))
        self.play(Write(Text("Maximum = 6 words", font_size=36, color=GREEN_B).to_edge(DOWN)))
        self.wait()
