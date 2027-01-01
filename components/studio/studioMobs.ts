/*
 * Mobject model + geometry helpers for the /studio full-scene engine.
 * Live objects are PlacedObject-shaped (the renderer draws snapshots of
 * them); coordinates are Manim units, x in [-7.11, 7.11], y in [-4, 4],
 * y up. Path/line mobjects keep x=y=0 and absolute points with baked
 * transforms; centred shapes keep x/y/scale/rot fields.
 */
import type { PlacedObject, ShapeKind, ShapeSpec } from './studioLogic';
import { StudioParseError } from './studioPy';

export const PXU = 90;
export const X_MAX = 640 / PXU;
export const Y_MAX = 360 / PXU;

export class Vec {
  constructor(public x = 0, public y = 0, public z = 0) {}
}

export interface Mob extends PlacedObject {
  __mob: true;
  children?: Mob[];
  redrawFn?: unknown;
}

export const COLORS: Record<string, string> = {
  RED: '#fc6255', RED_A: '#ffb3ab', RED_B: '#ff987d', RED_C: '#ff7a59',
  RED_D: '#f62d14', RED_E: '#c2250f',
  BLUE: '#58c4dd', BLUE_A: '#c7e9f4', BLUE_B: '#9adcfa', BLUE_C: '#4bc2d0',
  BLUE_D: '#2e88b0', BLUE_E: '#0c6980',
  GREEN: '#83c167', GREEN_A: '#d9f2c8', GREEN_B: '#a5e894', GREEN_C: '#79c25f',
  GREEN_D: '#409932', GREEN_E: '#2e7d32',
  YELLOW: '#ffff00', YELLOW_A: '#ffffab', YELLOW_B: '#fdfd96', YELLOW_C: '#f9f968',
  YELLOW_D: '#e9e62a', YELLOW_E: '#c9c20e',
  ORANGE: '#ff862f', PURPLE: '#a741ff', PURPLE_A: '#d8b4fe', PURPLE_B: '#b98cff',
  PURPLE_C: '#9b5de5', PURPLE_D: '#7b2fbf', PURPLE_E: '#5e239d',
  PINK: '#ff69b4', WHITE: '#ffffff', BLACK: '#111111',
  GREY: '#888888', GRAY: '#888888', GREY_A: '#c9c9c9', GREY_B: '#a8a8a8',
  GREY_C: '#7b7b7b', GREY_D: '#5a5a5a', GREY_E: '#3d3d3d',
  MAROON: '#c55a11', TEAL: '#00b5ad', GOLD: '#ffc000', BROWN: '#8b5a2b',
  LIGHT_GREY: '#c9c9c9', LIGHT_GRAY: '#c9c9c9', DARK_GREY: '#5a5a5a', DARK_GRAY: '#5a5a5a',
  LIGHT_BLUE: '#9adcfa', LIGHT_GREEN: '#a5e894', LIGHT_ORANGE: '#ffb26b',
  DARK_BLUE: '#2e88b0', DARK_GREEN: '#409932', GOLD_A: '#ffe9a8', GOLD_B: '#ffd94d',
  GOLD_C: '#ffc000', GOLD_D: '#e0a800', GOLD_E: '#b8860b', BLUE_GREY: '#7b95a8',
  TEAL_A: '#9be8de', TEAL_B: '#4fd8cb', TEAL_D: '#009e94', TEAL_E: '#007a70',
  GRAY_A: '#c9c9c9', GRAY_B: '#a8a8a8', GRAY_C: '#7b7b7b', GRAY_D: '#5a5a5a', GRAY_E: '#3d3d3d',
  GREY_BROWN: '#a8977a', BROWN_A: '#c9a876', BROWN_B: '#a87c4f', BROWN_C: '#8b5a2b', BROWN_D: '#6b4423', BROWN_E: '#4a2f18',
  LIGHT_BROWN: '#c9a876', DARK_BROWN: '#6b4423',
};

export function resolveColor(v: unknown, line: number): string {
  if (typeof v === 'string') {
    const t = v.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(t)) return t.toLowerCase();
    const hit = COLORS[t.toUpperCase()];
    if (hit) return hit;
  }
  throw new StudioParseError(
    `Line ${line}: unknown color "${String(v)}". Try RED, BLUE, BLUE_C, GREEN, YELLOW, ORANGE, PURPLE, WHITE or "#ff8800".`,
  );
}

export function defaultSpec(kind: ShapeKind): ShapeSpec {
  return {
    kind, color: COLORS.WHITE, fillColor: COLORS.WHITE, fillOpacity: 0,
    radius: 1, width: 2, height: 2, sides: 5, points: [], text: '',
    fontSize: 48, strokeWidth: 3,
  };
}

export function clonePlaced(o: PlacedObject): PlacedObject {
  return {
    ...o,
    spec: {
      ...o.spec,
      points: o.spec.points.map((p) => [p[0], p[1]] as [number, number]),
    },
    children: o.children?.map(clonePlaced),
  };
}

export function cloneMob(o: Mob): Mob {
  const c = clonePlaced(o) as Mob;
  c.__mob = true;
  c.children = o.children?.map(cloneMob);
  return c;
}

export function assignMob(target: Mob, state: Mob): void {
  target.spec = { ...state.spec, points: state.spec.points.map((p) => [p[0], p[1]] as [number, number]) };
  target.x = state.x; target.y = state.y;
  target.scale = state.scale; target.opacity = state.opacity;
  target.rot = state.rot;
  target.children = state.children?.map(cloneMob);
}

export function textSize(spec: ShapeSpec): { w: number; h: number } {
  const lines = spec.text.split('\n');
  const maxLen = Math.max(1, ...lines.map((l) => l.length));
  return {
    w: (maxLen * spec.fontSize * 0.58) / PXU,
    h: (lines.length * spec.fontSize * 1.15) / PXU,
  };
}

export interface BBox { minX: number; minY: number; maxX: number; maxY: number }

function rotPt(x: number, y: number, cx: number, cy: number, a: number): [number, number] {
  const c = Math.cos(a); const s = Math.sin(a);
  const dx = x - cx; const dy = y - cy;
  return [cx + dx * c - dy * s, cy + dx * s + dy * c];
}

function leafBBox(mob: Mob, dx: number, dy: number, s: number): BBox {
  const { spec } = mob;
  const cx = mob.x + dx; const cy = mob.y + dy;
  const rot = mob.rot ?? 0;
  const box = (hw: number, hh: number): BBox => {
    const c = Math.abs(Math.cos(rot)); const sn = Math.abs(Math.sin(rot));
    const w = hw * c + hh * sn; const h = hw * sn + hh * c;
    return { minX: cx - w, minY: cy - h, maxX: cx + w, maxY: cy + h };
  };
  switch (spec.kind) {
    case 'circle':
    case 'dot':
      return box(spec.radius * s, spec.radius * s);
    case 'square':
    case 'rectangle':
      return box((spec.width / 2) * s, (spec.height / 2) * s);
    case 'ellipse':
      return box((spec.width / 2) * s, (spec.height / 2) * s);
    case 'triangle':
    case 'polygon': {
      const sides = spec.kind === 'triangle' ? 3 : spec.sides;
      const r = spec.radius * s;
      let b: BBox | null = null;
      for (let i = 0; i < sides; i++) {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / sides + rot;
        const px = cx + r * Math.cos(a); const py = cy + r * Math.sin(a);
        b = b ? {
          minX: Math.min(b.minX, px), minY: Math.min(b.minY, py),
          maxX: Math.max(b.maxX, px), maxY: Math.max(b.maxY, py),
        } : { minX: px, minY: py, maxX: px, maxY: py };
      }
      return b ?? { minX: cx, minY: cy, maxX: cx, maxY: cy };
    }
    case 'text': {
      const { w, h } = textSize(spec);
      return box((w / 2) * s, (h / 2) * s);
    }
    default: {
      // path / line / arrow: absolute points scaled about (mob.x, mob.y)
      let b: BBox | null = null;
      for (const p of spec.points) {
        let px = cx + p[0] * s; let py = cy + p[1] * s;
        if (rot) [px, py] = rotPt(px, py, cx, cy, rot);
        b = b ? {
          minX: Math.min(b.minX, px), minY: Math.min(b.minY, py),
          maxX: Math.max(b.maxX, px), maxY: Math.max(b.maxY, py),
        } : { minX: px, minY: py, maxX: px, maxY: py };
      }
      return b ?? { minX: cx, minY: cy, maxX: cx, maxY: cy };
    }
  }
}

export function bboxOf(mob: Mob): BBox {
  const walk = (m: Mob, dx: number, dy: number, s: number): BBox => {
    if (m.spec.kind === 'group' && m.children?.length) {
      let b: BBox | null = null;
      for (const ch of m.children) {
        const cb = walk(ch, dx + m.x, dy + m.y, s * m.scale);
        b = b ? {
          minX: Math.min(b.minX, cb.minX), minY: Math.min(b.minY, cb.minY),
          maxX: Math.max(b.maxX, cb.maxX), maxY: Math.max(b.maxY, cb.maxY),
        } : cb;
      }
      return b ?? { minX: dx, minY: dy, maxX: dx, maxY: dy };
    }
    return leafBBox(m, dx, dy, s * m.scale);
  };
  return walk(mob, 0, 0, 1);
}

export function centerOf(mob: Mob): Vec {
  const b = bboxOf(mob);
  return new Vec((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, 0);
}

const isPathKind = (k: ShapeKind) => k === 'path' || k === 'line' || k === 'arrow';

export function applyShift(mob: Mob, v: Vec): void {
  if (isPathKind(mob.spec.kind)) {
    mob.spec.points = mob.spec.points.map((p) => [p[0] + v.x, p[1] + v.y] as [number, number]);
  } else {
    mob.x += v.x; mob.y += v.y;
  }
}

export function applyScale(mob: Mob, f: number): void {
  if (mob.spec.kind === 'group') { mob.scale *= f; return; }
  if (isPathKind(mob.spec.kind)) {
    const c = centerOf(mob);
    mob.spec.points = mob.spec.points.map(
      (p) => [c.x + (p[0] - c.x) * f, c.y + (p[1] - c.y) * f] as [number, number],
    );
  } else mob.scale *= f;
}

export function applyStretch(mob: Mob, factor: number, dim: number): void {
  if (!Number.isFinite(factor) || factor <= 0) return;
  const fx = dim === 0 ? factor : 1;
  const fy = dim === 1 ? factor : 1;
  if (mob.spec.kind === 'group') {
    const c = centerOf(mob);
    for (const ch of mob.children ?? []) {
      ch.x = c.x + (ch.x - c.x) * fx;
      ch.y = c.y + (ch.y - c.y) * fy;
      applyStretch(ch, factor, dim);
    }
    return;
  }
  if (isPathKind(mob.spec.kind)) {
    const c = centerOf(mob);
    mob.spec.points = mob.spec.points.map(
      (p) => [c.x + (p[0] - c.x) * fx, c.y + (p[1] - c.y) * fy] as [number, number],
    );
    return;
  }
  if (mob.spec.kind === 'rectangle' || mob.spec.kind === 'square' || mob.spec.kind === 'ellipse') {
    mob.spec.width *= fx; mob.spec.height *= fy;
    return;
  }
  if (mob.spec.kind === 'circle' || mob.spec.kind === 'dot') {
    mob.spec.kind = 'ellipse';
    mob.spec.width = mob.spec.radius * 2 * fx;
    mob.spec.height = mob.spec.radius * 2 * fy;
    return;
  }
  mob.scale *= factor;
}

export function applyMoveTo(mob: Mob, pt: Vec): void {
  const c = centerOf(mob);
  applyShift(mob, new Vec(pt.x - c.x, pt.y - c.y, 0));
}

export function applyRotate(mob: Mob, angle: number, about?: Vec): void {
  if (mob.spec.kind === 'group') { mob.rot = (mob.rot ?? 0) + angle; return; }
  if (isPathKind(mob.spec.kind)) {
    const c = about ?? centerOf(mob);
    mob.spec.points = mob.spec.points.map((p) => rotPt(p[0], p[1], c.x, c.y, angle) as [number, number]);
    return;
  }
  mob.rot = (mob.rot ?? 0) + angle;
  if (about) {
    const [nx, ny] = rotPt(mob.x, mob.y, about.x, about.y, angle);
    mob.x = nx; mob.y = ny;
  }
}

export function applyToEdge(mob: Mob, dir: Vec, buff: number): void {
  const b = bboxOf(mob);
  const w = b.maxX - b.minX; const h = b.maxY - b.minY;
  const cx = (b.minX + b.maxX) / 2; const cy = (b.minY + b.maxY) / 2;
  const nx = dir.x > 0.01 ? X_MAX - buff - w / 2 : dir.x < -0.01 ? -X_MAX + buff + w / 2 : cx;
  const ny = dir.y > 0.01 ? Y_MAX - buff - h / 2 : dir.y < -0.01 ? -Y_MAX + buff + h / 2 : cy;
  applyMoveTo(mob, new Vec(nx, ny, 0));
}

export function applyToCorner(mob: Mob, dir: Vec, buffX: number, buffY: number): void {
  const b = bboxOf(mob);
  const w = b.maxX - b.minX; const h = b.maxY - b.minY;
  const cx = (b.minX + b.maxX) / 2; const cy = (b.minY + b.maxY) / 2;
  const nx = dir.x > 0.01 ? X_MAX - buffX - w / 2 : dir.x < -0.01 ? -X_MAX + buffX + w / 2 : cx;
  const ny = dir.y > 0.01 ? Y_MAX - buffY - h / 2 : dir.y < -0.01 ? -Y_MAX + buffY + h / 2 : cy;
  applyMoveTo(mob, new Vec(nx, ny, 0));
}

export function applyNextTo(mob: Mob, target: BBox, dir: Vec, buff: number): void {
  const b = bboxOf(mob);
  const w = b.maxX - b.minX; const h = b.maxY - b.minY;
  const tcx = (target.minX + target.maxX) / 2; const tcy = (target.minY + target.maxY) / 2;
  const nx = dir.x > 0.01 ? target.maxX + buff + w / 2 : dir.x < -0.01 ? target.minX - buff - w / 2 : tcx;
  const ny = dir.y > 0.01 ? target.maxY + buff + h / 2 : dir.y < -0.01 ? target.minY - buff - h / 2 : tcy;
  applyMoveTo(mob, new Vec(nx, ny, 0));
}

const SUBS: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', 'x': 'ₓ', 'n': 'ₙ', 'i': 'ᵢ',
};
const SUPERS: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', 'n': 'ⁿ',
};
const TEXSYMS: Record<string, string> = {
  theta: 'θ', alpha: 'α', beta: 'β', gamma: 'γ', phi: 'φ', pi: 'π',
  lambda: 'λ', angle: '∠', cdot: '·', times: '×', leq: '≤', geq: '≥',
  infty: '∞', Delta: 'Δ', Omega: 'Ω', sin: 'sin', cos: 'cos', tan: 'tan',
};

export function prettyTex(raw: string): string {
  let s = raw;
  s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2');
  s = s.replace(/\\sqrt\{([^{}]+)\}/g, '√($1)');
  s = s.replace(/\\([A-Za-z]+)/g, (_m, name: string) => TEXSYMS[name] ?? name);
  const script = (ch: '_' | '^', map: Record<string, string>) =>
    s.replace(new RegExp(`\\${ch}\\{([^{}]+)\\}|\\${ch}([A-Za-z0-9+\\-])`, 'g'), (_m, braced: string, single: string) => {
      const body = braced ?? single ?? '';
      return [...body].map((c) => map[c] ?? c).join('');
    });
  s = script('_', SUBS);
  s = script('^', SUPERS);
  return s.replace(/[{}]/g, '').trim() || raw;
}
