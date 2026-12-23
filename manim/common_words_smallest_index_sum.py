"""Common Words, Smallest Index Sum (LeetCode #599) — walkthrough: common-words-smallest-index-sum.

Render:  manim -qm --format=mp4 manim/common_words_smallest_index_sum.py CommonWordsSmallestSum

Design source for the client-side React scene
components/manim/scenes/Dec23AcceptedPoolScenes.tsx (CommonWordsSmallestSumScene).
Matches Example 2: list1 = ["Shogun","Tapioca Express","Burger King","KFC"],
list2 = ["KFC","Shogun","Burger King"]. Index sums: KFC 3+0=3, Shogun 0+1=1,
Burger King 2+2=4. Smallest is Shogun, so the answer is ["Shogun"].
"""
from manim import *


class CommonWordsSmallestSum(Scene):
    def construct(self):
        list1 = ["Shogun", "Tapioca Express", "Burger King", "KFC"]
        list2 = ["KFC", "Shogun", "Burger King"]
        title = Text("Common Words, Smallest Index Sum", font_size=36, weight=BOLD).to_edge(UP, buff=0.45)
        self.play(Write(title), run_time=0.8)

        def row(words, y, color, x0):
            g = VGroup()
            for i, w in enumerate(words):
                box = RoundedRectangle(corner_radius=0.12, width=2.6, height=0.62, color=color, fill_opacity=0.08)
                box.move_to([x0 + i * 2.7, y, 0])
                lab = Text(w, font_size=22).move_to(box.get_center())
                g.add(VGroup(box, lab))
            return g

        row1 = row(list1, 1.15, BLUE_B, -4.05)
        row2 = row(list2, -0.15, YELLOW, -2.7)
        lab1 = Text("list1", font_size=24, color=BLUE_B).move_to([-6.1, 1.15, 0])
        lab2 = Text("list2", font_size=24, color=YELLOW).move_to([-6.1, -0.15, 0])
        caption = Text("Index list1 in a hash map, then scan list2 and add positions.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(LaggedStart(*[Create(w) for w in row1], lag_ratio=0.08, run_time=1.0))
        self.play(LaggedStart(*[Create(w) for w in row2], lag_ratio=0.08, run_time=1.0))
        self.play(Write(lab1), Write(lab2), Write(caption), run_time=0.8)

        # KFC: 3 + 0 = 3, then Shogun: 0 + 1 = 1 wins
        self.play(Indicate(row1[3], color=YELLOW), Indicate(row2[0], color=YELLOW), run_time=0.8)
        caption_new = Text("KFC: 3 + 0 = 3. Best so far is 3.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(Transform(caption, caption_new), run_time=0.8)

        self.play(Indicate(row1[0], color=GREEN_B), Indicate(row2[1], color=GREEN_B), run_time=0.8)
        caption_new2 = Text("Shogun: 0 + 1 = 1 — beats 3. Burger King (2 + 2 = 4) cannot.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(Transform(caption, caption_new2), run_time=0.8)

        answer = Text('Answer: ["Shogun"]   (smallest index sum = 1)', font_size=32, weight=BOLD, color=GREEN_B).next_to(title, DOWN, buff=0.4)
        self.play(Write(answer), run_time=0.9)
        self.wait(1.8)
