'use client';

import { AnswerLine, Caption, Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, pulse } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

/** Client-side recreation of manim/binary_signal_streak.py (11.5s). */
export default function BinarySignalStreakScene({ time }: ManimSceneProps) {
  const nums = [1, 1, 0, 1, 1, 1];
  const size = 92;
  const gap = 28;
  const totalW = nums.length * size + (nums.length - 1) * gap;
  const x0 = (1280 - totalW) / 2;
  const cy = 300;
  const stepStart = (i: number) => 3.3 + i * 1.0;

  // Counters: a number counts once its step is about halfway through,
  // mirroring the Transform in the Manim scene.
  let streak = 0;
  let best = 0;
  nums.forEach((n, i) => {
    if (time >= stepStart(i) + 0.35) {
      streak = n === 1 ? streak + 1 : 0;
      best = Math.max(best, streak);
    }
  });

  const countersP = fadeIn(time, 2.4, 0.6);

  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>
        Binary Signal Streak — longest run of 1s
      </StageTitle>
      <AnswerLine time={time} start={9.3}>
        Longest streak = 3
      </AnswerLine>

      {nums.map((n, i) => {
        const p = fadeIn(time, 0.9 + i * 0.18, 0.55);
        if (p <= 0) return null;
        const x = x0 + i * (size + gap);
        const pulseP = pulse(time, stepStart(i), stepStart(i) + 0.65);
        const active = pulseP > 0;
        const stroke = active ? (n === 1 ? C.green : C.red) : C.grey;
        const scale = 1 + 0.07 * pulseP;
        const cx = x + size / 2;
        return (
          <g
            key={i}
            opacity={p}
            transform={`translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`}
          >
            <rect
              x={x}
              y={cy - size / 2}
              width={size}
              height={size}
              fill="rgba(255,255,255,0.08)"
              stroke={stroke}
              strokeWidth={active ? 6 : 3}
            />
            <text
              x={cx}
              y={cy + 17}
              textAnchor="middle"
              fontSize={48}
              fontFamily={SERIF}
              fill={n === 1 ? C.green : C.red}
            >
              {n}
            </text>
          </g>
        );
      })}

      {countersP > 0 && (
        <>
          <text x={340} y={475} textAnchor="middle" fontSize={34} fontFamily={SERIF} fill={C.yellow} opacity={countersP}>
            current streak: {streak}
          </text>
          <text x={940} y={475} textAnchor="middle" fontSize={34} fontFamily={SERIF} fill={C.blue} opacity={countersP}>
            best so far: {best}
          </text>
        </>
      )}

      <Caption time={time} showStart={2.4} hideStart={stepStart(2)}>
        A 1 extends the streak. A 0 resets it to zero.
      </Caption>
      <Caption time={time} showStart={stepStart(2)} hideStart={9.3}>
        A 0 breaks the run — streak back to 0, best is kept.
      </Caption>
      <Caption time={time} showStart={9.3}>
        One pass, one counter for the streak, one for the best.
      </Caption>
    </Stage>
  );
}
