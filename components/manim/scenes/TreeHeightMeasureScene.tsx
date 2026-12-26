'use client';

import { AnswerLine, Caption, Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, pulse, seg } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

const NODES: Record<number, { x: number; y: number }> = {
  1: { x: 640, y: 195 },
  2: { x: 405, y: 335 },
  3: { x: 875, y: 335 },
  4: { x: 285, y: 475 },
  5: { x: 525, y: 475 },
  6: { x: 620, y: 565 },
};
const EDGES: [number, number][] = [
  [1, 2],
  [1, 3],
  [2, 4],
  [2, 5],
  [5, 6],
];

/** Client-side recreation of manim/tree_height_measure.py (12.2s). */
export default function TreeHeightMeasureScene({ time }: ManimSceneProps) {
  const r = 42;
  const leafStart = (order: number) => 3.9 + order * 0.55;
  const leaves = [4, 3, 6];
  const pathStart = 8.4;
  // Trim an edge to the border of both endpoint circles so the stroke
  // never runs underneath a node or across its numeral (owner screenshot
  // showed the green path striking through 1, 2 and 5). Returns null
  // until the growing edge has cleared the start circle.
  const trimmedEdge = (a: number, b: number, p: number) => {
    const dx = NODES[b].x - NODES[a].x;
    const dy = NODES[b].y - NODES[a].y;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const startDist = r + 2;
    const dist = Math.min(p * len, len - r - 2);
    if (dist <= startDist) return null;
    return {
      sx: NODES[a].x + ux * startDist,
      sy: NODES[a].y + uy * startDist,
      ex: NODES[a].x + ux * dist,
      ey: NODES[a].y + uy * dist,
    };
  };

  return (
    <Stage>
      <StageTitle time={time} start={0} size={40}>
        Tree Height Measure — longest root-to-leaf path
      </StageTitle>
      <AnswerLine time={time} start={9.6}>
        Tree height = 3
      </AnswerLine>

      {/* edges */}
      {EDGES.map(([a, b], i) => {
        const p = seg(time, 2.1 + i * 0.18, 2.7 + i * 0.18);
        if (p <= 0) return null;
        const e = trimmedEdge(a, b, p);
        if (!e) return null;
        return (
          <line
            key={`${a}-${b}`}
            x1={e.sx}
            y1={e.sy}
            x2={e.ex}
            y2={e.ey}
            stroke={C.grey}
            strokeWidth={4}
          />
        );
      })}

      {/* highlighted tallest path 1 -> 2 -> 5 -> 6 */}
      {([[1, 2], [2, 5], [5, 6]] as [number, number][]).map(([a, b], i) => {
        const p = seg(time, pathStart + i * 0.25, pathStart + 0.7 + i * 0.25);
        if (p <= 0) return null;
        const e = trimmedEdge(a, b, p);
        if (!e) return null;
        return (
          <line
            key={`path-${a}-${b}`}
            x1={e.sx}
            y1={e.sy}
            x2={e.ex}
            y2={e.ey}
            stroke={C.green}
            strokeWidth={9}
          />
        );
      })}

      {/* nodes */}
      {Object.entries(NODES).map(([key, pos], i) => {
        const v = Number(key);
        const p = fadeIn(time, 0.9 + i * 0.18, 0.6);
        if (p <= 0) return null;
        const leafOrder = leaves.indexOf(v);
        const leafPulse = leafOrder >= 0 ? pulse(time, leafStart(leafOrder), leafStart(leafOrder) + 0.55) : 0;
        const isTwo = v === 2 && time >= 7.1;
        const stroke = isTwo ? C.green : leafPulse > 0 ? C.yellow : C.white;
        return (
          <g key={v} opacity={p}>
            <circle cx={pos.x} cy={pos.y} r={r} fill="rgba(10,10,10,0.96)" stroke={stroke} strokeWidth={leafPulse > 0 || isTwo ? 5 : 3} />
            <text x={pos.x} y={pos.y + 14} textAnchor="middle" fontSize={38} fontFamily={SERIF} fill={C.white}>
              {v}
            </text>
          </g>
        );
      })}

      {/* leaf height tags */}
      {leaves.map((v, order) => {
        const p = fadeIn(time, leafStart(order), 0.4);
        if (p <= 0) return null;
        return (
          <text key={`leaf-${v}`} x={NODES[v].x} y={NODES[v].y + (v === 6 ? 70 : 76)} textAnchor="middle" fontSize={30} fontFamily={SERIF} fill={C.yellow} opacity={p}>
            0
          </text>
        );
      })}

      {/* node 5 and node 2 tags */}
      {fadeIn(time, 6.0, 0.5) > 0 && (
        <text x={NODES[5].x + 62} y={NODES[5].y + 10} fontSize={30} fontFamily={SERIF} fill={C.green} opacity={fadeIn(time, 6.0, 0.5)}>
          1 + max(0, 0) = 1
        </text>
      )}
      {fadeIn(time, 7.1, 0.5) > 0 && (
        <text x={NODES[2].x - 62} y={NODES[2].y + 10} textAnchor="end" fontSize={30} fontFamily={SERIF} fill={C.green} opacity={fadeIn(time, 7.1, 0.5)}>
          1 + max(0, 1) = 2
        </text>
      )}

      <Caption time={time} showStart={3.0} hideStart={9.6}>
        Leaves have height 0. A parent is 1 + the taller child.
      </Caption>
      <Caption time={time} showStart={9.6} color={C.green}>
        Root height = 1 + max(2, 0) = 3 edges. That is the answer.
      </Caption>
    </Stage>
  );
}
