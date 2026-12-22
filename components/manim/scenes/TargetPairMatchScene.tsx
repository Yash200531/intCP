'use client';

import { AnswerLine, Caption, Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, pulse } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

/** Client-side recreation of manim/target_pair_match.py (10.5s). */
export default function TargetPairMatchScene({ time }: ManimSceneProps) {
  const nums = [2, 7, 11, 15];
  const size = 96;
  const gap = 30;
  const totalW = nums.length * size + (nums.length - 1) * gap;
  const x0 = (1280 - totalW) / 2;
  const cy = 300;

  const boxStroke = (i: number): { stroke: string; width: number } => {
    if (time >= 7.3 && (i === 0 || i === 1)) return { stroke: C.green, width: 6 };
    if (i === 0 && pulse(time, 3.3, 4.1) > 0) return { stroke: C.yellow, width: 6 };
    if (i === 1 && pulse(time, 5.6, 6.5) > 0) return { stroke: C.green, width: 6 };
    return { stroke: C.grey, width: 3 };
  };

  const seenP = fadeIn(time, 2.5, 0.6);

  return (
    <Stage>
      <StageTitle time={time} start={0} size={48}>
        Target Pair Match
      </StageTitle>
      <AnswerLine time={time} start={8.3}>
        Answer: [0, 1] because 2 + 7 = 9
      </AnswerLine>

      {nums.map((n, i) => {
        const p = fadeIn(time, 0.9 + i * 0.25, 0.6);
        if (p <= 0) return null;
        const x = x0 + i * (size + gap);
        const cx = x + size / 2;
        const { stroke, width } = boxStroke(i);
        return (
          <g key={i} opacity={p}>
            <rect
              x={x}
              y={cy - size / 2}
              width={size}
              height={size}
              fill="rgba(255,255,255,0.08)"
              stroke={stroke}
              strokeWidth={width}
            />
            <text x={cx} y={cy + 17} textAnchor="middle" fontSize={48} fontFamily={SERIF} fill={C.white}>
              {n}
            </text>
            <text x={cx} y={cy + size / 2 + 42} textAnchor="middle" fontSize={30} fontFamily={SERIF} fill={C.grey}>
              [{i}]
            </text>
          </g>
        );
      })}

      {seenP > 0 && (
        <text x={170} y={485} fontSize={36} fontFamily={SERIF} fill={C.yellow} opacity={seenP}>
          {time < 4.9 ? 'seen so far:  { }' : 'seen so far:  { 2 -> [0] }'}
        </text>
      )}

      <Caption time={time} showStart={2.5} hideStart={5.6}>
        9 - 2 = 7. Is 7 already seen? No — remember 2.
      </Caption>
      <Caption time={time} showStart={6.2} color={C.green}>
        Next number is 7. 9 - 7 = 2. Is 2 seen? YES — at [0]!
      </Caption>
    </Stage>
  );
}
