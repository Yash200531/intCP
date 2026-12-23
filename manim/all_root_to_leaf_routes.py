"""All Root-to-Leaf Routes (LeetCode #257) — walkthrough: all-root-to-leaf-routes.

Render:  manim -qm --format=mp4 manim/all_root_to_leaf_routes.py AllRootToLeafRoutes

Design source for the client-side React scene
components/manim/scenes/Dec23AcceptedPoolScenes.tsx (AllRootToLeafRoutesScene).
Tree [1,2,3,null,5]: carry the path string down; each leaf completes a route.
Routes: "1->2->5" and "1->3".
"""
from manim import *


class AllRootToLeafRoutes(Scene):
    def construct(self):
        title = Text("All Root-to-Leaf Routes", font_size=36, weight=BOLD).to_edge(UP, buff=0.45)
        self.play(Write(title), run_time=0.8)

        layout = {1: (0, 1.55), 2: (-2.2, 0.45), 3: (2.2, 0.45), 5: (-2.2, -0.65)}
        # node 5 is the right child of 2 in [1,2,3,null,5]
        nodes = {}
        group = VGroup()
        for v, pos in layout.items():
            c = Circle(radius=0.42, color=GREY_B, fill_opacity=0.08).move_to([pos[0], pos[1], 0])
            lab = Text(str(v), font_size=38).move_to(c.get_center())
            nodes[v] = VGroup(c, lab)
            group.add(nodes[v])
        self.play(LaggedStart(*[Create(n) for n in nodes.values()], lag_ratio=0.1, run_time=1.2))

        caption = Text("Carry the path down: 1, then 1->2, then 1->2->5 at the leaf.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(Write(caption), run_time=0.8)
        self.play(nodes[5].animate.set_color(GREEN_B), run_time=0.7)
        caption_new = Text("Leaf 5 ends one route. Leaf 3 ends the other: 1->3.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(Transform(caption, caption_new), nodes[3].animate.set_color(GREEN_B), run_time=0.9)

        answer = Text('Answer: ["1->2->5", "1->3"]', font_size=34, weight=BOLD, color=GREEN_B).next_to(title, DOWN, buff=0.4)
        self.play(Write(answer), run_time=0.9)
        self.wait(1.8)
