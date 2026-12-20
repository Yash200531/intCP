'use client';

import { AnswerLine, Caption, Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, pulse, seg } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

/** Client-side recreation of manim/bracket_balance.py (13.5s). */
export default function BracketBalanceScene({ time }: ManimSceneProps) {
  const s = '({[]})';
  const xs = [390, 490, 590, 690, 790, 890];
  const cy = 250;
  const pushStart = (i: number) => 3.7 + i * 0.95;
  // Closers ] } ) at indices 5,4,3 pop stack boxes 2,1,0.
  const popStart = (k: number) => 6.6 + k * 1.3;
  const stackTopY = 419;
  const stackStep = 80;

  const charColor = (i: number): string => {
    if (i >= 3) {
      const k = 5 - i; // closer index 5 -> pop 0, 4 -> 1, 3 -> 2
      if (pulse(time, popStart(k), popStart(k) + 0.7) > 0 || time >= popStart(k) + 0.7) return C.green;
      return C.white;
    }
    return C.yellow;
  };

  return (
    <Stage>
      <StageTitle time={time} start={0} size={40}>
        Bracket Balance — a stack remembers what to close
      </StageTitle>
      <AnswerLine time={time} start={11.4}>
        Balanced: True
      </AnswerLine>

      {/* the string */}
      {s.split('').map((ch, i) => {
        const p = fadeIn(time, 0.9 + i * 0.22, 0.5);
        if (p <= 0) return null;
        const isCloser = i >= 3;
        const k = isCloser ? 5 - i : -1;
        const pulseP = isCloser ? pulse(time, popStart(k), popStart(k) + 0.7) : pulse(time, pushStart(i), pushStart(i) + 0.7);
        return (
          <text
            key={i}
            x={xs[i]}
            y={cy + 26}
            textAnchor="middle"
            fontSize={80}
            fontFamily={SERIF}
            fill={charColor(i)}
            opacity={p}
            transform={pulseP > 0 ? `translate(${xs[i]} ${cy}) scale(${1 + 0.15 * pulseP}) translate(${-xs[i]} ${-cy})` : undefined}
          >
            {ch}
          </text>
        );
      })}

      {/* stack label */}
      {fadeIn(time, 2.4, 0.5) > 0 && (
        <text x={640} y={350} textAnchor="middle" fontSize={34} fontFamily={SERIF} fill={C.blue} opacity={fadeIn(time, 2.4, 0.5)}>
          stack:
        </text>
      )}

      {/* stack boxes: pushed ( { [ then popped in reverse */}
      {[0, 1, 2].map((slot) => {
        const pushP = fadeIn(time, pushStart(slot), 0.6);
        if (pushP < 1 && pushP <= 0) return null;
        const k = 2 - slot; // slot 2 ([) pops first
        const popOut = seg(time, popStart(k) + 0.7, popStart(k) + 1.1);
        const opacity = pushP * (1 - popOut);
        if (opacity <= 0.01) return null;
        const y = stackTopY + slot * stackStep;
        const popPulse = pulse(time, popStart(k), popStart(k) + 0.7);
        const dropY = (1 - pushP) * -16 + popOut * 14;
        return (
          <g key={slot} opacity={opacity} transform={`translate(0 ${dropY})`}>
            <rect
              x={640 - 34}
              y={y - 34}
              width={68}
              height={68}
              fill="rgba(124,196,255,0.15)"
              stroke={popPulse > 0 ? C.green : C.blue}
              strokeWidth={popPulse > 0 ? 6 : 3}
            />
            <text x={640} y={y + 14} textAnchor="middle" fontSize={44} fontFamily={SERIF} fill={C.yellow}>
              {s[slot]}
            </text>
          </g>
        );
      })}

      <Caption time={time} showStart={2.9} hideStart={10.5}>
        Open bracket? Push it. Close bracket? It must match the top.
      </Caption>
      <Caption time={time} showStart={10.5} color={C.green}>
        Every closer matched the top, and the stack is empty. Balanced!
      </Caption>
    </Stage>
  );
}
