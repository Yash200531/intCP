/*
 * Studio ( /studio ) — full-code Manim-style scene editor data.
 * The compiler is the restricted full-scene engine in
 * studioEngine.ts (classes, helpers, loops, numpy-lite vectors);
 * it compiles a complete program to a keyframed timeline the
 * client SVG renderer draws. Nothing is eval'd, no Python runs.
 */
import { compileStudioProgram, StudioParseError } from './studioEngine';

export type StudioTemplateId =
  | 'shape-transform'
  | 'fade-slide'
  | 'grow-shrink'
  | 'write-title'
  | 'bent-pencil';

export interface StudioTemplate {
  id: StudioTemplateId;
  name: string;
  blurb: string;
  defaultCode: string;
}

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  {
    id: 'shape-transform',
    name: 'Shape Transformation',
    blurb: 'Create a circle, then Transform it into a square and a triangle.',
    defaultCode: `from manim import *

class ShapeTransformation(Scene):
    def construct(self):
        circle = Circle(color=BLUE)
        square = Square(color=RED)
        triangle = Triangle(color=GREEN)

        self.play(Create(circle))
        self.play(Transform(circle, square), run_time=2)
        self.play(Transform(circle, triangle), run_time=2)
        self.wait(1)`,
  },
  {
    id: 'fade-slide',
    name: 'Fade & Slide',
    blurb: 'Fade a box in, write a label, slide and recolour with .animate.',
    defaultCode: `from manim import *

class FadeAndSlide(Scene):
    def construct(self):
        box = Rectangle(width=3, height=2, color=ORANGE)
        label = Text("intCP", color=YELLOW)
        label.shift(DOWN * 2.2)

        self.play(FadeIn(box))
        self.play(Write(label))
        self.play(box.animate.shift(RIGHT * 2).set_color(GREEN), run_time=1.5)
        self.play(FadeOut(box), FadeOut(label))
        self.wait(0.5)`,
  },
  {
    id: 'grow-shrink',
    name: 'Grow & Shrink',
    blurb: 'Grow a dot from the centre, draw a ring, then scale and recolour.',
    defaultCode: `from manim import *

class GrowAndShrink(Scene):
    def construct(self):
        dot = Dot(color=YELLOW)
        ring = Circle(radius=1.5, color=GREEN)

        self.play(GrowFromCenter(dot))
        self.play(Create(ring))
        self.play(dot.animate.scale(3), ring.animate.set_color(PURPLE), run_time=2)
        self.play(FadeOut(dot), FadeOut(ring))`,
  },
  {
    id: 'write-title',
    name: 'Write Title',
    blurb: 'Draw a frame, write the title, then tint the fill.',
    defaultCode: `from manim import *

class WriteTitle(Scene):
    def construct(self):
        frame = Rectangle(width=6, height=2.5, color=BLUE)
        title = Text("Hello Studio", color=WHITE)

        self.play(Create(frame), Write(title))
        self.play(frame.animate.set_fill(color=BLUE, opacity=0.3))
        self.wait(1)`,
  },
  {
    id: 'bent-pencil',
    name: 'Bent Pencil',
    blurb: 'Full custom scene: helpers, phases, waits — write the whole program, then Run.',
    defaultCode: `from manim import *
import numpy as np

class BentPencilRefraction(Scene):
    def construct(self):
        np.random.seed(42)
        self.camera.background_color = "#1a1a2e"
        caption = Text("Refraction of Light", font_size=34, color=WHITE)
        caption.to_edge(DOWN, buff=0.4)

        # === PHASE 1: Question and Phenomenon (~10s) ===
        self.phase1_sketch()

        # === PHASE 2: Refraction Explanation (~30s) ===
        self.phase2_diagram(caption)

        # === PHASE 3: Return to Phenomenon and Conclusion (~20s) ===
        self.phase3_conclusion(caption)

        self.wait(1)

    # helpers
    def jittered_vmobject(self, points, color=WHITE, stroke_width=5, jitter=0.04):
        """Return a VMobject with corner points perturbed by jitter."""
        pts = []
        for p in points:
            offset = np.array([
                (np.random.rand() - 0.5) * 2 * jitter,
                (np.random.rand() - 0.5) * 2 * jitter,
                0
            ])
            pts.append(p + offset)
        vm = VMobject(color=color, stroke_width=stroke_width, fill_opacity=0)
        vm.set_points_as_corners(pts)
        return vm

    def create_glass_outline(self):
        """Hand-drawn glass outline (beaker side-view)."""
        pts = [
            np.array([-1.8, 2.6, 0]),
            np.array([-1.9, 1.8, 0]),
            np.array([-2.0, 0.8, 0]),
            np.array([-2.0, -0.2, 0]),
            np.array([-2.0, -1.2, 0]),
            np.array([-1.9, -2.4, 0]),
            np.array([-1.4, -2.8, 0]),
            np.array([-0.6, -3.0, 0]),
            np.array([0.4, -3.0, 0]),
            np.array([1.2, -2.8, 0]),
            np.array([1.9, -2.4, 0]),
            np.array([2.0, -2.0, 0]),
            np.array([2.0, -1.2, 0]),
            np.array([2.0, -0.2, 0]),
            np.array([2.0, 0.8, 0]),
            np.array([1.9, 1.8, 0]),
            np.array([1.8, 2.6, 0]),
        ]
        return self.jittered_vmobject(pts, color=WHITE, stroke_width=5, jitter=0.04)

    def create_water(self):
        """Water fill and hand-drawn water surface line."""
        water_level_y = -0.3
        glass_left_x = -1.95
        glass_right_x = 1.95
        glass_bottom_y = -2.85

        fill = Polygon(
            [glass_left_x + 0.1, glass_bottom_y + 0.1, 0],
            [glass_right_x - 0.1, glass_bottom_y + 0.1, 0],
            [glass_right_x - 0.1, water_level_y, 0],
            [glass_left_x + 0.1, water_level_y, 0],
            color=BLUE_D,
            fill_opacity=0.25,
            stroke_width=0,
        )
        surface = self.jittered_vmobject(
            [np.array([glass_left_x, water_level_y, 0]),
             np.array([glass_right_x, water_level_y, 0])],
            color=BLUE_C, stroke_width=4, jitter=0.04,
        )
        return fill, surface

    def create_bent_pencil(self):
        """Pencil that appears bent at the water surface."""
        water_y = -0.3
        top = np.array([1.5, 2.8, 0])
        entry = np.array([0.1, water_y, 0])
        apparent_bottom = np.array([-0.7, -2.4, 0])

        above = self.jittered_vmobject(
            [top, entry], color=YELLOW, stroke_width=7, jitter=0.025
        )
        below = self.jittered_vmobject(
            [entry, apparent_bottom], color=YELLOW, stroke_width=7, jitter=0.025
        )
        tip_dir = normalize(apparent_bottom - entry)
        tip_angle = np.arctan2(tip_dir[1], tip_dir[0])
        tip = Triangle(color=YELLOW, fill_opacity=1, stroke_width=0)
        tip.scale(0.18).move_to(apparent_bottom)
        tip.rotate(tip_angle - PI/2)
        return above, below, tip

    def phase1_sketch(self):
        glass = self.create_glass_outline()
        water_fill, water_surface = self.create_water()
        pencil_above, pencil_below, pencil_tip = self.create_bent_pencil()

        self.play(Create(glass), run_time=3.5)
        self.play(FadeIn(water_fill), Create(water_surface), run_time=1.5)
        self.play(Create(pencil_above), Create(pencil_below), FadeIn(pencil_tip), run_time=3)
        self.wait(2)

        self.sketch_group = VGroup(
            glass, water_fill, water_surface,
            pencil_above, pencil_below, pencil_tip,
        )
        self.water_y_sketch = -0.3
        self.bend_point_sketch = np.array([0.1, -0.3, 0])

    def phase2_diagram(self, caption):
        surface_y = 0.0
        tip = np.array([-1.5, -3.0, 0])
        refraction_pt = np.array([1.0, surface_y, 0])
        eye_pos = np.array([5.0, 2.5, 0])

        surface_line = Line(LEFT * 6.5 + UP * surface_y, RIGHT * 6.5 + UP * surface_y,
                            color=BLUE_C, stroke_width=5)
        surface_label = Text("Water Surface", font_size=22, color=BLUE_C)
        surface_label.next_to(surface_line, UP, buff=0.15)

        water_label = Text("Water  (n = 1.33)", font_size=22, color=BLUE_D)
        water_label.to_corner(DL, buff=0.8).shift(UP * 0.3)
        air_label = Text("Air  (n = 1.00)", font_size=22, color=GRAY)
        air_label.to_corner(UL, buff=0.8).shift(DOWN * 0.3)

        pencil_top = np.array([2.5, 2.5, 0])
        real_pencil = Line(pencil_top, tip, color=YELLOW, stroke_width=7)
        pencil_label = Text("Pencil", font_size=22, color=YELLOW)
        pencil_label.next_to(real_pencil, RIGHT, buff=0.3)

        incident_ray = Arrow(tip, refraction_pt, color=RED, stroke_width=3,
                             buff=0, max_tip_length_to_length_ratio=0.12)
        refracted_ray = Arrow(refraction_pt, eye_pos, color=RED, stroke_width=3,
                              buff=0, max_tip_length_to_length_ratio=0.08)

        normal = DashedLine(refraction_pt + UP * 2.5, refraction_pt + DOWN * 3.0,
                            color=WHITE, stroke_width=2, dash_length=0.15)
        normal_label = Text("Normal", font_size=20, color=WHITE)
        normal_label.next_to(normal, RIGHT, buff=0.15)

        arc_r = 0.65
        normal_down_line = Line(refraction_pt, refraction_pt + DOWN * 1.0)
        incident_line = Line(refraction_pt, tip)
        angle_1 = Angle(normal_down_line, incident_line, radius=arc_r,
                        color=GREEN, stroke_width=3, fill_opacity=0)
        theta1 = MathTex(r"\\theta_1", font_size=32, color=GREEN)
        theta1.next_to(angle_1.get_center() + DOWN * 0.2 + LEFT * 0.3, DR, buff=0.1)

        normal_up_line = Line(refraction_pt, refraction_pt + UP * 1.0)
        refracted_line = Line(refraction_pt, eye_pos)
        angle_2 = Angle(normal_up_line, refracted_line, radius=arc_r,
                        color=GREEN, stroke_width=3, fill_opacity=0)
        theta2 = MathTex(r"\\theta_2", font_size=32, color=GREEN)
        theta2.next_to(angle_2.get_center() + UP * 0.3 + RIGHT * 0.3, UL, buff=0.1)

        ref_dir = normalize(eye_pos - refraction_pt)
        apparent_end = refraction_pt - ref_dir * 3.5
        apparent_line = DashedLine(refraction_pt, apparent_end,
                                   color=ORANGE, stroke_width=3, dash_length=0.15)
        apparent_label = Text("Apparent\\nposition", font_size=18, color=ORANGE)
        apparent_label.next_to(apparent_end, LEFT, buff=0.2)

        eye = self.create_eye_symbol(eye_pos)

        diagram_basic = VGroup(surface_line, surface_label, water_label, air_label,
                               real_pencil, pencil_label)
        diagram_rays = VGroup(incident_ray, refracted_ray)
        diagram_normal = VGroup(normal, normal_label)
        diagram_angles = VGroup(angle_1, theta1, angle_2, theta2)
        diagram_apparent = VGroup(apparent_line, apparent_label, eye)

        self.diagram_all = VGroup(
            diagram_basic, diagram_rays, diagram_normal,
            diagram_angles, diagram_apparent
        )

        self.play(
            FadeOut(self.sketch_group),
            FadeIn(diagram_basic),
            FadeIn(caption),
            run_time=2,
        )
        self.wait(1)
        self.play(Create(incident_ray), Create(refracted_ray), run_time=2)
        self.wait(2)
        self.play(Create(normal), Write(normal_label), run_time=1.5)
        self.wait(2)
        self.play(Create(angle_1), Write(theta1), run_time=1.5)
        self.wait(1)
        self.play(Create(angle_2), Write(theta2), run_time=1.5)
        self.wait(2)
        self.play(Create(apparent_line), Write(apparent_label), FadeIn(eye), run_time=2)
        self.wait(2)
        self.wait(11)

    def phase3_conclusion(self, caption):
        self.play(
            FadeOut(self.diagram_all),
            FadeIn(self.sketch_group),
            run_time=2,
        )
        self.wait(0.5)

        highlight = Circle(radius=0.28, color=YELLOW, stroke_width=5, fill_opacity=0)
        highlight.move_to(self.bend_point_sketch)

        self.play(Create(highlight), run_time=0.8)
        self.play(highlight.animate.scale(1.6).set_stroke(width=2.5), run_time=0.8)
        self.play(highlight.animate.scale(1/1.6).set_stroke(width=5), run_time=0.8)
        self.wait(0.5)

        arrow_start = self.bend_point_sketch + LEFT * 2.5 + UP * 0.8
        arrow_end = self.bend_point_sketch + LEFT * 0.35 + UP * 0.15
        arrow = Arrow(arrow_start, arrow_end, color=YELLOW, stroke_width=4, buff=0)
        bend_label = Text("Apparent\\nBend", font_size=22, color=YELLOW)
        bend_label.next_to(arrow, LEFT, buff=0.2)

        self.play(Create(arrow), Write(bend_label), run_time=2)
        self.wait(12.5)
        self.play(FadeOut(caption), run_time=0.5)

    def create_eye_symbol(self, position):
        """Simple eye icon looking left."""
        eye_outline = Ellipse(width=0.55, height=0.32, color=WHITE, stroke_width=2.5)
        pupil = Circle(radius=0.09, color=WHITE, fill_opacity=1)
        pupil.move_to(eye_outline.get_center() + LEFT * 0.13)
        eye_grp = VGroup(eye_outline, pupil)
        eye_grp.move_to(position)
        return eye_grp`,
  },
];

export function getStudioTemplate(id: StudioTemplateId): StudioTemplate {
  return STUDIO_TEMPLATES.find((t) => t.id === id) ?? STUDIO_TEMPLATES[0];
}

export const SUPPORTED_SYNTAX = [
  'Write a complete program: a class YourScene(Scene) with def construct(self):',
  'Helper methods with def name(self, ...):, loops, if/else, tuple returns and self.* storage all work.',
  'Shapes: Circle, Square, Rectangle, Triangle, RegularPolygon, Ellipse, Dot, Line, DashedLine, Arrow, Polygon, VMobject, Text, MathTex (rendered as text), VGroup, Angle.',
  'Move shapes with .scale(), .shift(), .move_to(), .rotate(), .next_to(), .to_edge() and .animate.',
  'Animate with self.play(Create(...), FadeIn(...), FadeOut(...), Write(...), Transform(a, b), run_time=...) and self.wait(...).',
  'numpy-lite: np.array([x, y, 0]) vectors, np.random.seed/rand, np.arctan2, normalize(), RIGHT/UP/LEFT/DOWN, PI.',
  'Limits: 400 shapes, 160 steps, 240s total, run_time up to 30s and wait up to 60s, so playback never lags.',
  'Anything else fails with a plain line-numbered message instead of a frozen page.',
];

export type ShapeKind =
  | 'circle' | 'square' | 'rectangle' | 'triangle' | 'polygon'
  | 'line' | 'dot' | 'text' | 'path' | 'ellipse' | 'arrow' | 'group';

export interface ShapeSpec {
  kind: ShapeKind;
  color: string;
  fillColor: string;
  fillOpacity: number;
  strokeWidth: number;
  dashed?: boolean;
  dashLength?: number;
  tipRatio?: number;
  closed?: boolean;
  radius: number;
  width: number;
  height: number;
  sides: number;
  points: [number, number][];
  text: string;
  fontSize: number;
}

export interface PlacedObject {
  name: string;
  spec: ShapeSpec;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  rot?: number;
  children?: PlacedObject[];
}

export type ActionKind =
  | 'create' | 'transform' | 'fadein' | 'fadeout' | 'grow' | 'write' | 'add';

export interface StepAction {
  kind: ActionKind;
  name: string;
  shiftX: number;
  shiftY: number;
}

export interface StudioStep {
  duration: number;
  before: PlacedObject[];
  after: PlacedObject[];
  actions: StepAction[];
}

export interface StudioProgram {
  title: string;
  steps: StudioStep[];
  duration: number;
  background?: string;
}

export type StudioParseResult =
  | { ok: true; program: StudioProgram }
  | { ok: false; error: string };

export function parseStudioCode(code: string): StudioParseResult {
  try {
    return { ok: true, program: compileStudioProgram(code.trim()) };
  } catch (e) {
    if (e instanceof StudioParseError) return { ok: false, error: e.message };
    return {
      ok: false,
      error: 'That scene code could not be run — check the line for a typo or an unsupported name.',
    };
  }
}
