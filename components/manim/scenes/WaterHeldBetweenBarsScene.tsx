'use client';

import { AnswerLine, Caption, Stage, StageTitle } from '../Stage';
import { C, lerp, seg } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

/** Client-side recreation of manim/water_held_between_bars.py (10.7s). */
export default function WaterHeldBetweenBarsScene({ time }: ManimSceneProps) {
  const heights = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1];
  const unit = 78;
  const groundY = 530;
  const barW = 62;
  const gap = 12;
  const step = barW + gap;
  const totalW = heights.length * step - gap;
  const x0 = (1280 - totalW) / 2;

  const levels = heights.map((_, i) => {
    const leftMax = Math.max(...heights.slice(0, i + 1));
    const rightMax = Math.max(...heights.slice(i));
    return Math.min(leftMax, rightMax);
  });
  const waterIdx = levels.map((lvl, i) => (lvl > heights[i] ? i : -1)).filter((i) => i >= 0);
  const groundP = seg(time, 0.8, 1.6);

  return (
    <Stage>
      <StageTitle time={time} start={0} size={46}>
        Water held between bars
      </StageTitle>
      <AnswerLine time={time} start={8.2} color={C.blue}>
        Trapped water = 6 units
      </AnswerLine>

      <line
        x1={x0 - 30}
        y1={groundY}
        x2={lerp(x0 - 30, x0 + totalW + 30, groundP)}
        y2={groundY}
        stroke={C.grey}
        strokeWidth={4}
      />

      {heights.map((h, i) => {
        if (h === 0) return null;
        const p = seg(time, 0.9 + i * 0.13, 1.6 + i * 0.13);
        const hgt = h * unit * p;
        return (
          <rect
            key={i}
            x={x0 + i * step}
            y={groundY - hgt}
            width={barW}
            height={hgt}
            fill={C.grey}
          />
        );
      })}

      {waterIdx.map((i, order) => {
        const p = seg(time, 5.0 + order * 0.28, 5.8 + order * 0.28);
        const bottom = groundY - heights[i] * unit;
        const hgt = (levels[i] - heights[i]) * unit * p;
        if (hgt <= 0) return null;
        return (
          <rect
            key={i}
            x={x0 + i * step}
            y={bottom - hgt}
            width={barW}
            height={hgt}
            fill={C.water}
            opacity={0.85}
          />
        );
      })}

      <Caption time={time} showStart={3.0} hideStart={4.6}>
        Water can only sit where bars on BOTH sides hold it in.
      </Caption>
      <Caption time={time} showStart={4.6} hideStart={8.2}>
        Each column fills up to the shorter of its tallest left and right bars.
      </Caption>
      <Caption time={time} showStart={8.2}>
        Add up every blue unit — that is the answer.
      </Caption>
    </Stage>
  );
}
