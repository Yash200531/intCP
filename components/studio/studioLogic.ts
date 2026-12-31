/*
 * Studio ( /studio ) — restricted Manim-style code parser.
 *
 * The editor holds a full ManimCE-style program (from manim import *,
 * class X(Scene), construct, shapes, self.play...). Nothing is eval'd
 * and no Python runs: a strict line parser recognises a documented
 * subset — a handful of shapes, methods and animations — and compiles
 * it to a keyframed timeline the existing client SVG renderer draws.
 * Anything outside the subset is a plain-text, line-numbered error.
 */

export type StudioTemplateId =
  | 'shape-transform'
  | 'fade-slide'
  | 'grow-shrink'
  | 'write-title';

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
];

export function getStudioTemplate(id: StudioTemplateId): StudioTemplate {
  return STUDIO_TEMPLATES.find((t) => t.id === id) ?? STUDIO_TEMPLATES[0];
}

export const SUPPORTED_SYNTAX: string[] = [
  'Circle, Square, Rectangle, Triangle, RegularPolygon, Line, Dot, Text',
  'color=RED/BLUE/GREEN/YELLOW/ORANGE/PURPLE/WHITE/... or "#hex"',
  '.scale(n) · .shift(RIGHT * 2) · .move_to(...) · .set_color(...) · .set_fill(...)',
  'Create · Transform · FadeIn · FadeOut · GrowFromCenter · Write',
  'obj.animate... in self.play, run_time=, self.wait(), self.add(), self.remove()',
];

export type ShapeKind =
  | 'circle'
  | 'square'
  | 'rectangle'
  | 'triangle'
  | 'polygon'
  | 'line'
  | 'dot'
  | 'text';

export interface ShapeSpec {
  kind: ShapeKind;
  color: string;
  fillColor: string;
  fillOpacity: number;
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
}

export type ActionKind =
  | 'create'
  | 'transform'
  | 'fadein'
  | 'fadeout'
  | 'grow'
  | 'write'
  | 'add';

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
}

const COLORS: Record<string, string> = {
  RED: '#fc6255',
  BLUE: '#58c4dd',
  GREEN: '#83c167',
  YELLOW: '#ffff00',
  ORANGE: '#ff862f',
  PURPLE: '#a741ff',
  PINK: '#ff69b4',
  WHITE: '#ffffff',
  BLACK: '#111111',
  GREY: '#888888',
  GRAY: '#888888',
  MAROON: '#c55a11',
  TEAL: '#00b5ad',
  GOLD: '#ffc000',
  BROWN: '#8b5a2b',
};

const DIRS: Record<string, [number, number]> = {
  RIGHT: [1, 0],
  LEFT: [-1, 0],
  UP: [0, 1],
  DOWN: [0, -1],
  ORIGIN: [0, 0],
};

class StudioParseError extends Error {}
function fail(message: string): never {
  throw new StudioParseError(message);
}

function stripComment(line: string): string {
  let inStr = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') inStr = !inStr;
    if (ch === '#' && !inStr) return line.slice(0, i);
  }
  return line;
}

/** Split on commas that are not inside (), [] or quotes. */
function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inStr = false;
  let cur = '';
  for (const ch of text) {
    if (ch === '"') inStr = !inStr;
    if (!inStr) {
      if (ch === '(' || ch === '[') depth++;
      if (ch === ')' || ch === ']') depth--;
      if (ch === ',' && depth === 0) {
        parts.push(cur.trim());
        cur = '';
        continue;
      }
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function parseNumber(raw: string, ctx: string): number {
  const t = raw.trim();
  if (/^-?\d+(?:\.\d+)?$/.test(t)) return Number.parseFloat(t);
  fail(`${ctx}: expected a plain number like 1.5 — got "${t}".`);
}

function parseColor(raw: string, ctx: string): string {
  const t = raw.trim();
  const quoted = t.match(/^"([^"]+)"$/);
  const name = (quoted ? quoted[1] : t).trim();
  if (/^#[0-9a-fA-F]{6}$/.test(name)) return name.toLowerCase();
  const upper = name.toUpperCase();
  if (COLORS[upper]) return COLORS[upper];
  fail(`${ctx}: unknown color "${name}". Try RED, BLUE, GREEN, YELLOW, ORANGE, PURPLE, WHITE or "#ff8800".`);
}

function parsePoint(raw: string, ctx: string): [number, number] {
  const t = raw.trim();
  const tuple = t.match(/^\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*(?:,\s*-?[\d.]+\s*)?\)$/);
  if (tuple) return [Number.parseFloat(tuple[1]), Number.parseFloat(tuple[2])];
  // Vector sums like RIGHT * 2 + UP * 1.5 (also LEFT * -1 style terms).
  const terms = t.split('+').map((s) => s.trim()).filter(Boolean);
  let x = 0;
  let y = 0;
  let ok = terms.length > 0;
  for (const term of terms) {
    const m = term.match(/^([A-Z]+)\s*(?:\*\s*(-?[\d.]+))?$/);
    const m2 = term.match(/^(-?[\d.]+)\s*\*\s*([A-Z]+)$/);
    const dirName = m ? m[1] : m2 ? m2[2] : '';
    const mult = m ? (m[2] ? Number.parseFloat(m[2]) : 1) : m2 ? Number.parseFloat(m2[1]) : 1;
    const dir = DIRS[dirName];
    if (!dir || Number.isNaN(mult)) {
      ok = false;
      break;
    }
    x += dir[0] * mult;
    y += dir[1] * mult;
  }
  if (!ok) {
    fail(`${ctx}: expected a direction like RIGHT * 2, UP, or a point like (1.5, 0) — got "${t}".`);
  }
  return [x, y];
}

function defaultSpec(kind: ShapeKind): ShapeSpec {
  return {
    kind,
    color: COLORS.WHITE,
    fillColor: COLORS.WHITE,
    fillOpacity: 0,
    radius: 1,
    width: 2,
    height: 2,
    sides: 5,
    points: [],
    text: '',
    fontSize: 48,
  };
}

function clonePlaced(obj: PlacedObject): PlacedObject {
  return { ...obj, spec: { ...obj.spec, points: obj.spec.points.map((p) => [...p] as [number, number]) } };
}

function applyMethod(obj: PlacedObject, method: string, argsRaw: string, ctx: string): void {
  const args = splitTopLevel(argsRaw);
  const kwargs = new Map<string, string>();
  const positional: string[] = [];
  for (const arg of args) {
    const m = arg.match(/^([a-z_]+)\s*=\s*(.+)$/);
    if (m) kwargs.set(m[1], m[2]);
    else positional.push(arg);
  }
  switch (method) {
    case 'scale': {
      const f = parseNumber(positional[0] ?? '', ctx);
      if (!(f > 0) || f > 20) fail(`${ctx}: scale factor must be between 0 and 20.`);
      obj.scale *= f;
      return;
    }
    case 'shift': {
      const [dx, dy] = parsePoint(positional.join(', '), ctx);
      obj.x += dx;
      obj.y += dy;
      return;
    }
    case 'move_to': {
      const [px, py] = parsePoint(positional.join(', '), ctx);
      obj.x = px;
      obj.y = py;
      return;
    }
    case 'set_color': {
      const c = parseColor(positional[0] ?? kwargs.get('color') ?? '', ctx);
      obj.spec.color = c;
      obj.spec.fillColor = c;
      return;
    }
    case 'set_fill': {
      const cRaw = kwargs.get('color') ?? positional[0];
      if (cRaw) {
        const c = parseColor(cRaw, ctx);
        obj.spec.fillColor = c;
        if (!positional.length) obj.spec.color = c;
      }
      const opRaw = kwargs.get('opacity') ?? positional[1];
      if (opRaw !== undefined) {
        const op = parseNumber(opRaw, ctx);
        if (op < 0 || op > 1) fail(`${ctx}: fill opacity must be between 0 and 1.`);
        obj.spec.fillOpacity = op;
      }
      return;
    }
    case 'set_opacity': {
      const op = parseNumber(positional[0] ?? '', ctx);
      if (op < 0 || op > 1) fail(`${ctx}: opacity must be between 0 and 1.`);
      obj.opacity = op;
      return;
    }
    default:
      fail(`${ctx}: .${method}() is not in the Studio subset yet. Supported: scale, shift, move_to, set_color, set_fill, set_opacity.`);
  }
}

/** Parse a `.method(args).method(args)` chain starting after a dot. */
function parseMethodChain(text: string, ctx: string): { method: string; args: string }[] {
  const chain: { method: string; args: string }[] = [];
  let rest = text;
  while (rest) {
    const m = rest.match(/^\.(\w+)\(/);
    if (!m) fail(`${ctx}: could not read ".${rest.slice(0, 24)}" — methods look like .shift(RIGHT * 2).`);
    const method = m[1];
    let i = m[0].length;
    let depth = 1;
    let inStr = false;
    const start = i;
    while (i < rest.length && depth > 0) {
      const ch = rest[i];
      if (ch === '"') inStr = !inStr;
      if (!inStr) {
        if (ch === '(') depth++;
        if (ch === ')') depth--;
      }
      i++;
    }
    if (depth !== 0) fail(`${ctx}: unbalanced parentheses in .${method}(...).`);
    chain.push({ method, args: rest.slice(start, i - 1) });
    rest = rest.slice(i);
  }
  return chain;
}

function extractCallArgs(text: string, openIndex: number, ctx: string): { argsRaw: string; rest: string } {
  let depth = 0;
  let inStr = false;
  for (let i = openIndex; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') inStr = !inStr;
    if (inStr) continue;
    if (ch === '(') depth++;
    if (ch === ')') {
      depth--;
      if (depth === 0) return { argsRaw: text.slice(openIndex + 1, i), rest: text.slice(i + 1) };
    }
  }
  fail(`${ctx}: unbalanced parentheses.`);
}

const SHAPE_KINDS: Record<string, ShapeKind> = {
  Circle: 'circle',
  Square: 'square',
  Rectangle: 'rectangle',
  Triangle: 'triangle',
  RegularPolygon: 'polygon',
  Line: 'line',
  Dot: 'dot',
  Text: 'text',
};

function parseConstructor(rhs: string, name: string, ctx: string): PlacedObject {
  const head = rhs.match(/^([A-Z]\w*)\(/);
  if (!head || !SHAPE_KINDS[head[1]]) {
    fail(`${ctx}: ${name} must be a shape like Circle(color=BLUE), Square(), Rectangle(width=3, height=2), Triangle(), Line(LEFT, RIGHT), Dot() or Text("hi").`);
  }
  const shapeName = head[1];
  const kind = SHAPE_KINDS[shapeName];
  const { argsRaw, rest } = extractCallArgs(rhs, head[0].length - 1, ctx);
  const segments = splitTopLevel(argsRaw);
  const kwargs = new Map<string, string>();
  const positional: string[] = [];
  for (const seg of segments) {
    const m = seg.match(/^([a-z_]+)\s*=\s*(.+)$/);
    if (m) kwargs.set(m[1], m[2]);
    else positional.push(seg);
  }
  const spec = defaultSpec(kind);
  const obj: PlacedObject = { name, spec, x: 0, y: 0, scale: 1, opacity: 1 };
  const numOf = (key: string, pos: number | undefined, fallback: number): number => {
    const raw = kwargs.get(key) ?? (pos !== undefined ? positional[pos] : undefined);
    return raw === undefined ? fallback : parseNumber(raw, ctx);
  };
  switch (kind) {
    case 'circle':
      spec.radius = numOf('radius', 0, 1);
      break;
    case 'square': {
      const side = numOf('side_length', 0, 2);
      spec.width = side;
      spec.height = side;
      break;
    }
    case 'rectangle':
      spec.width = numOf('width', undefined, 3);
      spec.height = numOf('height', undefined, 2);
      break;
    case 'polygon': {
      const sides = Math.round(numOf('sides', 0, 5));
      if (sides < 3 || sides > 12) fail(`${ctx}: RegularPolygon sides must be 3 to 12.`);
      spec.sides = sides;
      break;
    }
    case 'line': {
      const startRaw = kwargs.get('start') ?? positional[0];
      const endRaw = kwargs.get('end') ?? positional[1];
      if (!startRaw || !endRaw) fail(`${ctx}: Line needs two points like Line(LEFT * 2, RIGHT * 2).`);
      spec.points = [parsePoint(startRaw, ctx), parsePoint(endRaw, ctx)];
      break;
    }
    case 'dot':
      spec.radius = numOf('radius', undefined, 0.12);
      if (positional[0]) {
        const [px, py] = parsePoint(positional[0], ctx);
        obj.x = px;
        obj.y = py;
      }
      break;
    case 'text': {
      const textRaw = kwargs.get('text') ?? positional[0] ?? '';
      const quoted = textRaw.match(/^"([^"]*)"$/);
      if (!quoted) fail(`${ctx}: Text needs quoted words like Text("Hello Studio").`);
      spec.text = quoted[1];
      if (spec.text.length > 40) fail(`${ctx}: Text is limited to 40 characters on the Studio stage.`);
      spec.fontSize = numOf('font_size', undefined, 48);
      break;
    }
    case 'triangle':
      break;
  }
  if (kwargs.has('color')) {
    const c = parseColor(kwargs.get('color') as string, ctx);
    spec.color = c;
    spec.fillColor = c;
  }
  if (kwargs.has('fill_color')) {
    spec.fillColor = parseColor(kwargs.get('fill_color') as string, ctx);
  }
  if (kwargs.has('fill_opacity')) {
    const op = parseNumber(kwargs.get('fill_opacity') as string, ctx);
    if (op < 0 || op > 1) fail(`${ctx}: fill_opacity must be between 0 and 1.`);
    spec.fillOpacity = op;
  }
  if (kwargs.has('opacity')) {
    const op = parseNumber(kwargs.get('opacity') as string, ctx);
    if (op < 0 || op > 1) fail(`${ctx}: opacity must be between 0 and 1.`);
    obj.opacity = op;
  }
  if (rest.trim()) {
    for (const call of parseMethodChain(rest.trim(), ctx)) {
      applyMethod(obj, call.method, call.args, ctx);
    }
  }
  return obj;
}

function prettifyTitle(className: string): string {
  const spaced = className.replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  return spaced.trim() || 'Studio Scene';
}

export type StudioParseResult =
  | { ok: true; program: StudioProgram }
  | { ok: false; error: string };

export function parseStudioCode(code: string): StudioParseResult {
  try {
    return { ok: true, program: compileProgram(code) };
  } catch (error) {
    if (error instanceof StudioParseError) return { ok: false, error: error.message };
    return { ok: false, error: 'That scene code could not be read — check it against the supported shapes and animations.' };
  }
}

function compileProgram(code: string): StudioProgram {
  if (code.length > 6000) fail('Scene code is too long — keep it under 6000 characters.');
  const rawLines = code.split('\n');
  if (rawLines.length > 120) fail('Scene code is too long — 120 lines max.');

  const defs = new Map<string, PlacedObject>();
  let scene = new Map<string, PlacedObject>();
  const steps: StudioStep[] = [];
  let title = 'Studio Scene';

  const snapshot = (m: Map<string, PlacedObject>): PlacedObject[] =>
    [...m.values()].map(clonePlaced);

  const cloneScene = (m: Map<string, PlacedObject>): Map<string, PlacedObject> =>
    new Map([...m.entries()].map(([k, v]) => [k, clonePlaced(v)]));

  const needDef = (name: string, ctx: string): PlacedObject => {
    const def = defs.get(name);
    if (!def) fail(`${ctx}: "${name}" is not defined yet — create it first like ${name} = Circle(color=BLUE).`);
    return def;
  };

  const commitStep = (duration: number, actions: StepAction[], after: Map<string, PlacedObject>) => {
    if (steps.length >= 40) fail('Too many animation steps — keep self.play lines to 40 or fewer.');
    const total = steps.reduce((acc, s) => acc + s.duration, 0) + duration;
    if (total > 120) fail('The scene runs too long — keep the total run_time under 120 seconds.');
    steps.push({ duration, before: snapshot(scene), after: snapshot(after), actions });
    scene = after;
  };

  const parseDuration = (raw: string | undefined, ctx: string): number => {
    if (raw === undefined) return 1;
    const v = parseNumber(raw, ctx);
    if (v < 0.1 || v > 10) fail(`${ctx}: run_time must be between 0.1 and 10 seconds.`);
    return v;
  };

  rawLines.forEach((rawLine, i) => {
    const lineNo = i + 1;
    const ctx = `Line ${lineNo}`;
    const line = stripComment(rawLine).trim();
    if (!line) return;

    if (/^from\s+manim\s+import\s+\*$/.test(line) || /^import\s+manim\s*$/.test(line)) return;
    const classMatch = line.match(/^class\s+(\w+)\(Scene\)\s*:$/);
    if (classMatch) {
      title = prettifyTitle(classMatch[1]);
      return;
    }
    if (/^def\s+construct\(self\)\s*:$/.test(line)) return;
    if (/^self\.camera\.background_color\s*=/.test(line)) return;

    // self.wait(...)
    const waitMatch = line.match(/^self\.wait\((.*)\)$/);
    if (waitMatch) {
      const dur = waitMatch[1].trim() ? parseDuration(waitMatch[1].trim(), ctx) : 1;
      commitStep(dur, [], cloneScene(scene));
      return;
    }

    // self.add(obj) / self.remove(obj)
    const addMatch = line.match(/^self\.(add|remove)\((\w+)\)$/);
    if (addMatch) {
      const name = addMatch[2];
      const def = needDef(name, ctx);
      const after = cloneScene(scene);
      if (addMatch[1] === 'add') {
        after.set(name, clonePlaced(def));
        commitStep(0.5, [{ kind: 'add', name, shiftX: 0, shiftY: 0 }], after);
      } else {
        after.delete(name);
        commitStep(0.5, [{ kind: 'fadeout', name, shiftX: 0, shiftY: 0 }], after);
      }
      return;
    }

    // self.play(...)
    if (line.startsWith('self.play(') && line.endsWith(')')) {
      const inner = line.slice('self.play('.length, -1);
      const segments = splitTopLevel(inner);
      if (segments.length === 0) fail(`${ctx}: self.play needs an animation like Create(circle).`);
      let duration: number | undefined;
      const actions: StepAction[] = [];
      const after = cloneScene(scene);
      const seen = new Set<string>();

      const markName = (name: string) => {
        if (seen.has(name)) fail(`${ctx}: ${name} is animated twice in one self.play — split it into two plays.`);
        seen.add(name);
      };

      for (const seg of segments) {
        const rt = seg.match(/^run_time\s*=\s*(.+)$/);
        if (rt) {
          duration = parseDuration(rt[1], ctx);
          continue;
        }
        const animateMatch = seg.match(/^(\w+)\.animate(\..+)$/);
        if (animateMatch) {
          const name = animateMatch[1];
          needDef(name, ctx);
          markName(name);
          const target = clonePlaced(scene.get(name) ?? defs.get(name) as PlacedObject);
          for (const call of parseMethodChain(animateMatch[2], ctx)) {
            applyMethod(target, call.method, call.args, ctx);
          }
          after.set(name, target);
          actions.push({ kind: 'transform', name, shiftX: 0, shiftY: 0 });
          continue;
        }
        const animMatch = seg.match(/^([A-Z]\w*)\((.*)\)$/);
        if (!animMatch) {
          fail(`${ctx}: could not read "${seg.slice(0, 32)}" — animations look like Create(circle) or Transform(a, b).`);
        }
        const animName = animMatch[1];
        const aArgs = splitTopLevel(animMatch[2]);
        const positionalName = (idx: number) => {
          const v = aArgs[idx]?.trim();
          if (!v || !/^\w+$/.test(v)) fail(`${ctx}: ${animName} needs an object name like ${animName}(circle).`);
          return v;
        };
        switch (animName) {
          case 'Create':
          case 'GrowFromCenter':
          case 'Write':
          case 'FadeIn':
          case 'FadeOut': {
            const name = positionalName(0);
            const def = needDef(name, ctx);
            markName(name);
            if (animName === 'FadeOut') {
              after.delete(name);
              actions.push({ kind: 'fadeout', name, shiftX: 0, shiftY: 0 });
            } else {
              let sx = 0;
              let sy = 0;
              if (animName === 'FadeIn') {
                for (const extra of aArgs.slice(1)) {
                  const sm = extra.match(/^shift\s*=\s*(.+)$/);
                  if (sm) [sx, sy] = parsePoint(sm[1], ctx);
                }
              }
              after.set(name, clonePlaced(def));
              const kind: ActionKind =
                animName === 'Create' ? 'create'
                : animName === 'GrowFromCenter' ? 'grow'
                : animName === 'Write' ? 'write'
                : 'fadein';
              actions.push({ kind, name, shiftX: sx, shiftY: sy });
            }
            break;
          }
          case 'Transform':
          case 'ReplacementTransform': {
            const fromName = positionalName(0);
            const toName = positionalName(1);
            needDef(fromName, ctx);
            const toDef = needDef(toName, ctx);
            markName(fromName);
            const target = clonePlaced(toDef);
            target.name = fromName;
            after.set(fromName, target);
            actions.push({ kind: 'transform', name: fromName, shiftX: 0, shiftY: 0 });
            break;
          }
          default:
            fail(`${ctx}: ${animName}() is not in the Studio subset yet. Supported: Create, Transform, FadeIn, FadeOut, GrowFromCenter, Write and obj.animate...`);
        }
      }
      commitStep(duration ?? 1, actions, after);
      return;
    }

    // name = Shape(...)
    const assignMatch = line.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch && /^[A-Z]/.test(assignMatch[2])) {
      if (defs.size >= 20) fail(`${ctx}: too many objects — Studio stages hold 20 shapes max.`);
      defs.set(assignMatch[1], parseConstructor(assignMatch[2], assignMatch[1], ctx));
      return;
    }

    // name.method(...) standalone — applies instantly, like Manim.
    const methodMatch = line.match(/^([A-Za-z_]\w*)(\..+)$/);
    if (methodMatch) {
      const name = methodMatch[1];
      needDef(name, ctx);
      const chain = parseMethodChain(methodMatch[2], ctx);
      const def = defs.get(name) as PlacedObject;
      for (const call of chain) applyMethod(def, call.method, call.args, ctx);
      const inScene = scene.get(name);
      if (inScene) {
        const updated = clonePlaced(inScene);
        for (const call of chain) applyMethod(updated, call.method, call.args, ctx);
        scene.set(name, updated);
      }
      return;
    }

    fail(`${ctx}: could not read "${line.slice(0, 40)}" — use from manim import *, a class, shapes like Circle(color=BLUE), self.play(...) and self.wait(...).`);
  });

  if (steps.length === 0) {
    fail('No animation yet — add a self.play(...) line like self.play(Create(circle)).');
  }
  const duration = steps.reduce((acc, s) => acc + s.duration, 0);
  return { title, steps, duration };
}
