"""BST Pair to Target (LeetCode #653) — walkthrough: bst-pair-to-target.

Render:  manim -qm --format=mp4 manim/bst_pair_to_target.py BstPairToTarget

Design source for the client-side React scene
components/manim/scenes/Dec23AcceptedPoolScenes.tsx (BstPairToTargetScene).
BST [5,3,6,2,4,null,7], k = 9. Visit once, remember each value; a node wins
when k - v is already remembered: 3 + 6 = 9.
"""
from manim import *


class BstPairToTarget(Scene):
    def construct(self):
        k = 9
        title = Text("BST Pair to Target — find two nodes summing to 9", font_size=36, weight=BOLD).to_edge(UP, buff=0.45)
        self.play(Write(title), run_time=0.8)

        # nodes: (value, position)
        layout = {
            5: (0, 1.55), 3: (-2.0, 0.45), 6: (2.0, 0.45),
            2: (-3.2, -0.65), 4: (-0.9, -0.65), 7: (3.0, -0.65),
        }
        edges = [(5, 3), (5, 6), (3, 2), (3, 4), (6, 7)]
        nodes = {}
        group = VGroup()
        for v, pos in layout.items():
            c = Circle(radius=0.42, color=GREY_B, fill_opacity=0.08).move_to([pos[0], pos[1], 0])
            lab = Text(str(v), font_size=38).move_to(c.get_center())
            nodes[v] = VGroup(c, lab)
            group.add(nodes[v])
        self.play(LaggedStart(*[Create(nodes[a]) for a in layout], lag_ratio=0.1, run_time=1.2))

        seen = Text("seen so far:  { }", font_size=28, color=YELLOW).move_to([-3.1, -2.0, 0])
        caption = Text("Visit each node once. Before remembering v, check for k - v.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(Write(seen), Write(caption), run_time=0.8)

        order = [5, 3, 2, 4, 6, 7]
        remembered = []
        for v in order:
            need = k - v
            self.play(Indicate(nodes[v], color=YELLOW), run_time=0.55)
            if need in remembered:
                caption_new = Text(f"{need} + {v} = 9 — both numbers are in the tree!", font_size=26, color=GREEN_B).to_edge(DOWN, buff=0.5)
                self.play(
                    Transform(caption, caption_new),
                    nodes[need].animate.set_color(GREEN_B),
                    nodes[v].animate.set_color(GREEN_B),
                    run_time=0.9,
                )
                break
            remembered.append(v)
            seen_new = Text("seen so far:  { " + ", ".join(str(x) for x in remembered) + " }", font_size=28, color=YELLOW).move_to(seen.get_center())
            caption_new = Text(f"Need {need} for {v}? Not seen yet — remember {v}.", font_size=26).to_edge(DOWN, buff=0.5)
            self.play(Transform(seen, seen_new), Transform(caption, caption_new), run_time=0.7)
            self.wait(0.3)

        answer = Text("Answer: true   because   3 + 6 = 9", font_size=34, weight=BOLD, color=GREEN_B).next_to(title, DOWN, buff=0.4)
        self.play(Write(answer), run_time=0.9)
        self.wait(1.8)
