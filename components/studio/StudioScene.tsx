'use client';

/*
 * Studio scene renderer: draws a compiled StudioProgram (from the
 * restricted parser in studioLogic.ts) on the shared black 1280x720
 * Stage — the same SVG surface as the walkthrough Manim scenes.
 * Manim coordinates map x∈[-7.1,7.1], y∈[-4,4] onto the stage.
 * Create draws the outline (pathLength dash), GrowFromCenter scales
 * from the centre, Write reveals the text letter by letter, and
 * Transform interpolates geometry when kinds match (crossfade
 * otherwise) — an honest client-side approximation, no video.
 */

import { Stage } from '../manim/Stage';
import { clamp01, lerp, seg } from '../manim/sceneUtils';
import type {
  PlacedObject,
  ShapeSpec,
  StudioProgram,
} from './studioLogic';

const PX = 90;
const centerX = (x: number) => 640 + x * PX;
const centerY = (y: number) => 360 - y * PX;

function hexRgb(hex: string): [number, number, number] {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) return [255, 255, 255];
  const n = Number.parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(a: string, b: string, p: number): string {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${Math.round(lerp(ca[0], cb[0], p))},${Math.round(lerp(ca[1], cb[1], p))},${Math.round(lerp(ca[2], cb[2], p))})`;
}

function interpolateSpec(a: ShapeSpec, b: ShapeSpec, p: number): ShapeSpec {
  return {
    ...b,
    color: lerpColor(a.color, b.color, p),
    fillColor: lerpColor(a.fillColor, b.fillColor, p),
    fillOpacity: lerp(a.fillOpacity, b.fillOpacity, p),
    radius: lerp(a.radius, b.radius, p),
    width: lerp(a.width, b.width, p),
    height: lerp(a.height, b.height, p),
    fontSize: lerp(a.fontSize, b.fontSize, p),
    strokeWidth: lerp(a.strokeWidth ?? 3, b.strokeWidth ?? 3, p),
    points: a.points.map((pt, i) => {
      const bt = b.points[i] ?? pt;
      return [lerp(pt[0], bt[0], p), lerp(pt[1], bt[1], p)] as [number, number];
    }),
  };
}

function crossfade(a: PlacedObject, b: PlacedObject, p: number): PlacedObject[] {
  return [
    { ...a, opacity: a.opacity * (1 - p), scale: a.scale * (1 - 0.35 * p) },
    { ...b, opacity: b.opacity * p, scale: b.scale * (0.65 + 0.35 * p) },
  ];
}

function interpolatePlaced(a: PlacedObject, b: PlacedObject, p: number): PlacedObject[] {
  if (a.spec.kind !== b.spec.kind) return crossfade(a, b, p);
  if (a.spec.kind === 'group') {
    const ac = a.children ?? [];
    const bc = b.children ?? [];
    if (ac.length !== bc.length) return crossfade(a, b, p);
    const kids = ac.flatMap((child, i) => interpolatePlaced(child, bc[i], p));
    return [
      {
        ...b,
        spec: interpolateSpec(a.spec, b.spec, p),
        x: lerp(a.x, b.x, p),
        y: lerp(a.y, b.y, p),
        scale: lerp(a.scale, b.scale, p),
        opacity: lerp(a.opacity, b.opacity, p),
        rot: lerp(a.rot ?? 0, b.rot ?? 0, p),
        children: kids,
      },
    ];
  }
  if (a.spec.points.length !== b.spec.points.length) return crossfade(a, b, p);
  return [
    {
      ...b,
      spec: interpolateSpec(a.spec, b.spec, p),
      x: lerp(a.x, b.x, p),
      y: lerp(a.y, b.y, p),
      scale: lerp(a.scale, b.scale, p),
      opacity: lerp(a.opacity, b.opacity, p),
      rot: lerp(a.rot ?? 0, b.rot ?? 0, p),
    },
  ];
}

interface RenderOpts {
  opacityMul?: number;
  scaleMul?: number;
  drawP?: number;
  textP?: number;
  dx?: number;
  dy?: number;
}

function renderPlaced(obj: PlacedObject, opts: RenderOpts = {}): React.ReactNode {
  const { spec } = obj;
  const opacity = obj.opacity * (opts.opacityMul ?? 1);
  if (opacity <= 0.001) return null;
  const drawP = opts.drawP ?? 1;
  const sc = obj.scale * (opts.scaleMul ?? 1);
  const cx = centerX(obj.x + (opts.dx ?? 0));
  const cy = centerY(obj.y + (opts.dy ?? 0));
  const dashPx = Math.max(2, (spec.dashLength ?? 0.12) * PX * sc);
  const strokeDash =
    drawP < 0.999
      ? { pathLength: 100, strokeDasharray: 100, strokeDashoffset: 100 * (1 - drawP) }
      : spec.dashed
        ? { strokeDasharray: `${dashPx} ${dashPx * 0.7}` }
        : {};
  const fillProgress = drawP >= 0.999 ? 1 : clamp01((drawP - 0.8) / 0.2);
  const common = {
    stroke: spec.color,
    strokeWidth: spec.strokeWidth ?? 3,
    fill: spec.fillColor,
    fillOpacity: spec.fillOpacity * fillProgress,
    opacity,
  };
  const rotDeg = ((obj.rot ?? 0) * 180) / Math.PI;
  const rotT = rotDeg ? `rotate(${-rotDeg} ${cx} ${cy})` : undefined;
  const ptX = (mx: number) => centerX(obj.x + (opts.dx ?? 0) + mx * sc);
  const ptY = (my: number) => centerY(obj.y + (opts.dy ?? 0) + my * sc);

  switch (spec.kind) {
    case 'circle': {
      const r = Math.max(0.5, spec.radius * sc * PX);
      return <ellipse cx={cx} cy={cy} rx={r} ry={r} {...common} {...strokeDash} />;
    }
    case 'square':
    case 'rectangle': {
      const w = Math.max(1, spec.width * sc * PX);
      const h = Math.max(1, spec.height * sc * PX);
      return (
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} transform={rotT} {...common} {...strokeDash} />
      );
    }
    case 'triangle':
    case 'polygon': {
      const sides = spec.kind === 'triangle' ? 3 : spec.sides;
      const r = Math.max(1, spec.radius * sc * PX);
      const pts = Array.from({ length: sides }, (_, i) => {
        const ang = Math.PI / 2 + (obj.rot ?? 0) + (i * 2 * Math.PI) / sides;
        return `${cx + r * Math.cos(ang)},${cy - r * Math.sin(ang)}`;
      }).join(' ');
      return <polygon points={pts} {...common} {...strokeDash} />;
    }
    case 'line': {
      const [p1, p2] = spec.points;
      if (!p1 || !p2) return null;
      return (
        <line
          x1={ptX(p1[0])}
          y1={ptY(p1[1])}
          x2={ptX(p2[0])}
          y2={ptY(p2[1])}
          stroke={spec.color}
          strokeWidth={spec.strokeWidth ?? 4}
          strokeLinecap="round"
          opacity={opacity}
          pathLength={100}
          strokeDasharray={
            drawP < 0.999 ? 100 : spec.dashed ? `${dashPx} ${dashPx * 0.7}` : undefined
          }
          strokeDashoffset={drawP < 0.999 ? 100 * (1 - drawP) : undefined}
        />
      );
    }
    case 'path': {
      if (spec.points.length < 2) return null;
      const pts = spec.points.map((pt) => `${ptX(pt[0])},${ptY(pt[1])}`).join(' ');
      if (spec.closed) {
        return <polygon points={pts} {...common} {...strokeDash} />;
      }
      return (
        <polyline
          points={pts}
          fill="none"
          stroke={spec.color}
          strokeWidth={spec.strokeWidth ?? 3}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={opacity}
          {...strokeDash}
        />
      );
    }
    case 'ellipse': {
      const rx = Math.max(1, (spec.width * sc * PX) / 2);
      const ry = Math.max(1, (spec.height * sc * PX) / 2);
      return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={rotT} {...common} {...strokeDash} />;
    }
    case 'arrow': {
      const [p1, p2] = spec.points;
      if (!p1 || !p2) return null;
      const x1 = ptX(p1[0]); const y1 = ptY(p1[1]);
      const x2 = ptX(p2[0]); const y2 = ptY(p2[1]);
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 1) return null;
      const ux = (x2 - x1) / len; const uy = (y2 - y1) / len;
      const tipLen = Math.min(64, Math.max(10, len * (spec.tipRatio ?? 0.18)));
      const bx = x2 - ux * tipLen; const by = y2 - uy * tipLen;
      const hw = tipLen * 0.34;
      const head = `${x2},${y2} ${bx - uy * hw},${by + ux * hw} ${bx + uy * hw},${by - ux * hw}`;
      return (
        <g opacity={opacity}>
          <line x1={x1} y1={y1} x2={bx} y2={by} stroke={spec.color}
            strokeWidth={spec.strokeWidth ?? 4} strokeLinecap="round" />
          <polygon points={head} fill={spec.color} />
        </g>
      );
    }
    case 'group': {
      return (
        <g>
          {(obj.children ?? []).map((child, i) => (
            <g key={i}>
              {renderPlaced(child, {
                opacityMul: (opts.opacityMul ?? 1) * obj.opacity,
                scaleMul: (opts.scaleMul ?? 1) * obj.scale,
                drawP,
                textP: opts.textP,
                dx: (opts.dx ?? 0) + obj.x,
                dy: (opts.dy ?? 0) + obj.y,
              })}
            </g>
          ))}
        </g>
      );
    }
    case 'dot': {
      const r = Math.max(2, spec.radius * sc * PX);
      return <circle cx={cx} cy={cy} r={r} fill={spec.color} opacity={opacity} />;
    }
    case 'text': {
      const textP = opts.textP ?? 1;
      const visible =
        textP >= 0.999 ? spec.text : spec.text.slice(0, Math.ceil(textP * spec.text.length));
      if (!visible) return null;
      const lines = visible.split('\n');
      const fontPx = spec.fontSize * sc;
      return (
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fontPx}
          fontWeight={600}
          fontFamily="Arial, Helvetica, sans-serif"
          fill={spec.color}
          opacity={opacity}
          transform={rotT}
        >
          {lines.map((ln, i) => (
            <tspan key={i} x={cx} dy={i === 0 ? 0 : fontPx * 1.25}>
              {ln || ' '}
            </tspan>
          ))}
        </text>
      );
    }
    default:
      return null;
  }
}

interface Props {
  program: StudioProgram;
  time: number;
}

export default function StudioScene({ program, time }: Props) {
  const { steps, duration } = program;
  let start = 0;
  let step = steps[steps.length - 1];
  let p = 1;
  for (const s of steps) {
    if (time < start + s.duration) {
      step = s;
      p = s.duration > 0 ? seg(time, start, start + s.duration) : 1;
      break;
    }
    start += s.duration;
  }
  if (time >= duration && steps.length) {
    step = steps[steps.length - 1];
    p = 1;
  }

  const beforeByName = new Map((step?.before ?? []).map((o) => [o.name, o] as const));
  const afterByName = new Map((step?.after ?? []).map((o) => [o.name, o] as const));
  const names = [...new Set([...beforeByName.keys(), ...afterByName.keys()])];

  return (
    <Stage>
      {program.background ? (
        <rect x={0} y={0} width={1280} height={720} fill={program.background} />
      ) : null}
      {names.map((name) => {
        const before = beforeByName.get(name);
        const after = afterByName.get(name);
        const action = step?.actions.find((a) => a.name === name);
        if (!step || !action) {
          const obj = before ?? after;
          return obj ? <g key={name}>{renderPlaced(obj)}</g> : null;
        }
        switch (action.kind) {
          case 'create':
            return after ? <g key={name}>{renderPlaced(after, { drawP: p })}</g> : null;
          case 'grow':
            return after ? (
              <g key={name}>{renderPlaced(after, { scaleMul: Math.max(0.001, p) })}</g>
            ) : null;
          case 'write':
            return after ? <g key={name}>{renderPlaced(after, { textP: p })}</g> : null;
          case 'fadein':
          case 'add':
            return after ? (
              <g key={name}>
                {renderPlaced(after, {
                  opacityMul: p,
                  dx: action.shiftX * (1 - p) * 0.6,
                  dy: action.shiftY * (1 - p) * 0.6,
                })}
              </g>
            ) : null;
          case 'shrink':
            return before ? (
              <g key={name}>{renderPlaced(before, { scaleMul: Math.max(0.001, 1 - p), opacityMul: 1 - p })}</g>
            ) : null;
          case 'fadeout':
            return before ? (
              <g key={name}>{renderPlaced(before, { opacityMul: 1 - p })}</g>
            ) : null;
          case 'transform': {
            if (!before || !after) return null;
            return (
              <g key={name}>
                {interpolatePlaced(before, after, p).map((o, i) => (
                  <g key={i}>{renderPlaced(o)}</g>
                ))}
              </g>
            );
          }
          default:
            return null;
        }
      })}
    </Stage>
  );
}
