from manim import *


class StringPairMirrorsScene(Scene):
    """Design source for LeetCode #2744 (11.8s client-side recreation)."""

    def construct(self):
        title = Text("String Pair Mirrors", font_size=42).to_edge(UP, buff=0.35)
        question = Text('words = ["cd", "ac", "dc", "ca", "zz"]', font_size=30, color=GREY_B).next_to(title, DOWN, buff=0.35)

        words = ["cd", "ac", "dc", "ca", "zz"]
        boxes = VGroup()
        for word in words:
            box = Square(side_length=0.95, color=GREY_B, stroke_width=2)
            label = Text(word, font_size=38).move_to(box)
            boxes.add(VGroup(box, label))
        boxes.arrange(RIGHT, buff=0.28).next_to(question, DOWN, buff=0.55)

        waiting = Text("waiting = {cd, ac}", font_size=34).next_to(boxes, DOWN, buff=0.8)
        pair_one = Text("dc mirrors cd — pair 1", font_size=34, color=GREEN).move_to(waiting)
        pair_two = Text("pairs = 2 · zz is left waiting", font_size=34, color=GREEN).move_to(waiting)
        caption_one = Text("Keep each word waiting until its reversed partner appears.", font_size=27).to_edge(DOWN, buff=0.35)
        caption_two = Text("Removing the matched mirror prevents reuse.", font_size=27).to_edge(DOWN, buff=0.35)
        answer = Text("2 pairs: cd-dc and ac-ca", font_size=38, color=GREEN).next_to(title, DOWN, buff=0.25)

        self.play(FadeIn(title), FadeIn(question), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(box) for box in boxes], lag_ratio=0.18), run_time=1.4)
        self.play(FadeIn(waiting), FadeIn(caption_one), run_time=0.7)
        self.play(Transform(waiting, pair_one), run_time=0.8)
        self.play(Transform(waiting, pair_two), run_time=0.8)
        self.play(FadeTransform(caption_one, caption_two), FadeIn(answer), run_time=0.8)
        self.wait(1.2)
