'use client';

import { useId } from 'react';
import { AnswerLine, Caption, Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, lerp, seg } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

/** Client-side recreation of manim/linked_list_cycle.py (14.1s). */
export default function LinkedListCycleScene({ time }: ManimSceneProps) {
  const uid = useId().replace(/:/g, '');
  const values = [1, 2, 3, 4, 5];
  const xs = [220, 410, 600, 790, 980];
  const cy = 320;
  const r = 48;

  // Slow/fast node paths from the .py: pos(i) folds back to node 3 (index 2).
  const pos = (i: number) => (i < 3 ? i : 2 + ((i - 2) % 3));
  const slowPath = [0, pos(1), pos(2), pos(3)];
  const fastPath = [0, pos(2), pos(4), pos(6)];

  const ringAt = (path: number[]) => {
    for (let k = 1; k <= 3; k++) {
      const start = 7.0 + (k - 1) * 1.3;
      const p = seg(time, start, start + 0.9);
      if (p < 1) {
        return { x: lerp(xs[path[k - 1]], xs[path[k]], p), y: cy };
      }
    }
    return { x: xs[path[path.length - 1]], y: cy };
  };
  const slowPos = ringAt(slowPath);
  const fastPos = ringAt(fastPath);
  const ringsP = fadeIn(time, 6.3, 0.7);
  const met = time >= 10.9;
  const slowColor = met ? C.green : C.blue;
  const fastColor = met ? C.green : C.red;

  return (
    <Stage>
      <defs>
        <marker id={`${uid}-grey`} markerWidth={22} markerHeight={22} refX={17} refY={11} orient="auto" markerUnits="userSpaceOnUse">
          <path d="M0,0 L20,11 L0,22 Z" fill={C.grey} />
        </marker>
        <marker id={`${uid}-red`} markerWidth={22} markerHeight={22} refX={17} refY={11} orient="auto" markerUnits="userSpaceOnUse">
          <path d="M0,0 L20,11 L0,22 Z" fill={C.red} />
        </marker>
      </defs>

      <StageTitle time={time} start={0} size={40}>
        Linked List Cycle — slow runner vs fast runner
      </StageTitle>
      <AnswerLine time={time} start={11.9} size={40}>
        Meeting point = proof of a cycle
      </AnswerLine>

      {/* straight arrows */}
      {xs.slice(0, -1).map((x, i) => {
        const p = fadeIn(time, 2.2 + i * 0.25, 0.5);
        if (p <= 0) return null;
        return (
          <line
            key={i}
            x1={x + r + 6}
            y1={cy}
            x2={xs[i + 1] - r - 8}
            y2={cy}
            stroke={C.grey}
            strokeWidth={5}
            opacity={p}
            markerEnd={`url(#${uid}-grey)`}
          />
        );
      })}

      {/* loop-back arrow from node 5 under the row to node 3 */}
      {fadeIn(time, 3.4, 0.9) > 0 && (
        <path
          d={`M ${xs[4]} ${cy + r} C ${xs[4]} 525, ${xs[2]} 525, ${xs[2] + 6} ${cy + r + 4}`}
          fill="none"
          stroke={C.red}
          strokeWidth={5}
          opacity={fadeIn(time, 3.4, 0.9)}
          markerEnd={`url(#${uid}-red)`}
        />
      )}

      {/* nodes */}
      {values.map((v, i) => {
        const p = fadeIn(time, 0.9 + i * 0.2, 0.6);
        if (p <= 0) return null;
        return (
          <g key={v} opacity={p}>
            <circle cx={xs[i]} cy={cy} r={r} fill="rgba(255,255,255,0.08)" stroke={C.white} strokeWidth={3} />
            <text x={xs[i]} y={cy + 15} textAnchor="middle" fontSize={42} fontFamily={SERIF} fill={C.white}>
              {v}
            </text>
          </g>
        );
      })}

      {/* runner labels + rings */}
      {ringsP > 0 && (
        <>
          <text x={36} y={218} fontSize={32} fontFamily={SERIF} fill={C.blue} opacity={ringsP}>
            slow (+1)
          </text>
          <text x={36} y={262} fontSize={32} fontFamily={SERIF} fill={C.red} opacity={ringsP}>
            fast (+2)
          </text>
          <circle cx={slowPos.x} cy={slowPos.y} r={58} fill="none" stroke={slowColor} strokeWidth={6} opacity={ringsP} />
          <circle cx={fastPos.x} cy={fastPos.y} r={69} fill="none" stroke={fastColor} strokeWidth={6} opacity={ringsP} />
        </>
      )}

      <Caption time={time} showStart={4.5} hideStart={10.9}>
        This list loops. A hash set would work — but can we use no extra memory?
      </Caption>
      <Caption time={time} showStart={10.9} color={C.green}>
        They met inside the loop — fast lapped slow. There IS a cycle!
      </Caption>
    </Stage>
  );
}
