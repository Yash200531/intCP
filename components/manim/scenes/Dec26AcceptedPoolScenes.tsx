'use client';

import { AnswerLine, Caption, Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, seg } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

/**
 * Blended helpers (manim_skill moves + lispking visual rules): boxes are
 * created with DrawBorderThenFill and fade in with a shift, the single
 * main colour is blue and highlights transform smoothly via hotWindows
 * (colour/stroke lerp instead of instant swaps), step lines fade in
 * with a shift and progressively dim once the next step takes focus
 * (dimAt), and the yellow accent is reserved for the final AnswerLine.
 * Scene steps, copy and internal timings are unchanged; the player
 * supplies the slower pacing.
 */
interface BoxProps {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
  hot?: boolean;
  hotWindows?: { since: number; until?: number }[];
  time: number;
  start: number;
  labelSize?: number;
}

function lerpColor(a: string, b: string, p: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * p)).join(',')})`;
}

function Box({ x, y, w, h, label, sub, hot = false, hotWindows, time, start, labelSize = 38 }: BoxProps) {
  if (time < start) return null;
  const drawP = seg(time, start, start + 0.45);
  const fillP = seg(time, start + 0.15, start + 0.6);
  const labelP = seg(time, start + 0.2, start + 0.65);
  const enterP = fadeIn(time, start, 0.5);
  const hotP = hotWindows
    ? Math.max(
        0,
        ...hotWindows.map(
          ({ since, until }) =>
            seg(time, since, since + 0.4) *
            (until === undefined ? 1 : 1 - seg(time, until, until + 0.4))
        )
      )
    : hot
      ? 1
      : 0;
  const labelY = sub ? y + h / 2 - 6 : y + h / 2 + labelSize * 0.36;
  return (
    <g opacity={enterP} transform={`translate(0 ${12 * (1 - enterP)})`}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        pathLength={100}
        strokeDasharray={100}
        strokeDashoffset={100 * (1 - drawP)}
        fill={lerpColor('#ffffff', C.blue, hotP)}
        fillOpacity={(0.06 + 0.14 * hotP) * fillP}
        stroke={lerpColor(C.grey, C.blue, hotP)}
        strokeWidth={2 + 3 * hotP}
      />
      <text
        x={x + w / 2}
        y={labelY}
        textAnchor="middle"
        fontSize={labelSize}
        fontFamily={SERIF}
        fontWeight={hotP > 0.5 ? 700 : 400}
        fill={lerpColor(C.white, C.blue, hotP)}
        opacity={labelP}
      >
        {label}
      </text>
      {sub && (
        <text
          x={x + w / 2}
          y={y + h / 2 + 34}
          textAnchor="middle"
          fontSize={26}
          fontFamily={SERIF}
          fill={hotP > 0.5 ? C.white : C.grey}
          opacity={labelP}
        >
          {sub}
        </text>
      )}
    </g>
  );
}

function StageText({
  x = 640,
  y,
  children,
  time,
  start,
  dimAt,
  size = 32,
  color = C.white,
  anchor = 'middle',
}: {
  x?: number;
  y: number;
  children: string;
  time: number;
  start: number;
  dimAt?: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
}) {
  const p = fadeIn(time, start, 0.5);
  if (p <= 0) return null;
  const dim = dimAt === undefined ? 1 : 1 - 0.5 * seg(time, dimAt + 0.2, dimAt + 0.8);
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={size}
      fontFamily={SERIF}
      fill={color}
      opacity={p * dim}
      transform={`translate(0 ${14 * (1 - p)})`}
    >
      {children}
    </text>
  );
}

/** Client-side Manim recreation for LeetCode #2894 (11.6s). */
export function DivisibleVersusTheRestScene({ time }: ManimSceneProps) {
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Divisible Versus the Rest</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 37 - 18 = 19</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        n = 10, m = 3 — split 1 to 10 by divisibility
      </StageText>
      <Box x={165} y={225} w={230} h={110} label="55" sub="total 1 to 10" time={time} start={1.2} labelSize={46} />
      <Box x={525} y={225} w={230} h={110} label="18" sub="3 + 6 + 9" hotWindows={[{ since: 4.4 }]} time={time} start={1.6} labelSize={46} />
      <Box x={885} y={225} w={230} h={110} label="37" sub="the rest" hotWindows={[{ since: 5.8 }]} time={time} start={2.0} labelSize={46} />
      <StageText y={405} time={time} start={3.0} dimAt={4.4} size={32}>
        k = 10 / 3 = 3 multiples fit: 3, 6, 9
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        divisible = 3 x (1 + 2 + 3) = 18
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7} size={32}>
        rest = 55 - 18 = 37
      </StageText>
      <StageText y={537} time={time} start={7.0} size={34} color={C.blue}>
        not-divisible minus divisible: 37 - 18 = 19
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Two triangular sums: the total, and the multiples.</Caption>
      <Caption time={time} showStart={9.2}>The rest minus the multiples is the answer.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3038 (11.8s). */
export function KeepThatPairSumScene({ time }: ManimSceneProps) {
  const values = ['3', '2', '1', '4', '5'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Keep That Pair Sum</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 2 operations</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [3, 2, 1, 4, 5] — delete the front two each time
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={100}
          label={value}
          hotWindows={(i <= 1) ? [{ since: 3.0 }] : (i === 2) ? [{ since: 4.4 }] : (i === 3) ? [{ since: 4.4 }] : []}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={400} time={time} start={3.0} dimAt={4.4} size={32}>
        3 + 2 = 5, so the score to match is 5
      </StageText>
      <StageText y={444} time={time} start={4.4} dimAt={6} size={32}>
        1 + 4 = 5 — same score, operations = 2
      </StageText>
      <StageText y={488} time={time} start={6.0} size={32} color={C.blue}>
        only [5] remains — no pair is left to delete
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>The first pair sum is the score every pair must match.</Caption>
      <Caption time={time} showStart={9.2}>Both front pairs match, then the array runs out.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3105 (11.7s). */
export function LongestOneWayRunScene({ time }: ManimSceneProps) {
  const values = ['1', '4', '3', '3', '2'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Longest One-Way Run</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 2</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [1, 4, 3, 3, 2] — only climbs or only falls
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={100}
          label={value}
          hotWindows={(i <= 1) ? [{ since: 3.0, until: 4.4 }] : (i >= 1 && i <= 2) ? [{ since: 4.4, until: 5.8 }] : (i >= 3) ? [{ since: 7.2 }] : []}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={400} time={time} start={3.0} dimAt={4.4} size={32}>
        1 to 4 goes up: increasing run = 2
      </StageText>
      <StageText y={444} time={time} start={4.4} dimAt={5.8} size={32}>
        4 to 3 goes down: decreasing run = 2, up resets
      </StageText>
      <StageText y={488} time={time} start={5.8} dimAt={7.2} size={32}>
        3 to 3 is equal: both runs restart at 1
      </StageText>
      <StageText y={532} time={time} start={7.2} size={32} color={C.blue}>
        3 to 2 goes down again — best run stays 2
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Track the climbing run and the falling run together.</Caption>
      <Caption time={time} showStart={9.2}>Equal neighbours reset both; the best run seen wins.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3005 (11.8s). */
export function MostFrequentWinnersScene({ time }: ManimSceneProps) {
  const values = ['1', '2', '2', '3', '1', '4'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Most-Frequent Winners</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 2 + 2 = 4</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3.2} size={31} color={C.grey}>
        nums = [1, 2, 2, 3, 1, 4] — count every value first
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={115 + i * 180}
          y={225}
          w={150}
          h={100}
          label={value}
          hot={time >= 6.0 && (value === '1' || value === '2')}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={400} time={time} start={3.2} dimAt={4.6} size={32}>
        frequencies: 1 x2, 2 x2, 3 x1, 4 x1
      </StageText>
      <StageText y={444} time={time} start={4.6} dimAt={6} size={32}>
        maximum frequency = 2
      </StageText>
      <StageText y={488} time={time} start={6.0} size={32} color={C.blue}>
        winners 1 and 2 both sit on the peak: add 2 + 2
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>The peak wins, and every tie at the peak counts.</Caption>
      <Caption time={time} showStart={9.2}>Add the frequencies of all the winning values.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #2864 (11.6s). */
export function OddTailOnesFirstScene({ time }: ManimSceneProps) {
  const input = ['0', '1', '0', '1'];
  const output = ['1', '0', '0', '1'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Odd Tail, Ones First</StageTitle>
      <AnswerLine time={time} start={9.2}>{"Answer: \"1001\""}</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={5.4} size={31} color={C.grey}>
        {'s = "0101" — one 1 must end the number'}
      </StageText>
      {input.map((bit, i) => (
        <Box
          key={`in-${i}`}
          x={340 + i * 185}
          y={215}
          w={150}
          h={95}
          label={bit}
          hotWindows={(bit === '1') ? [{ since: 4.4 }] : []}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      {output.map((bit, i) => (
        <Box
          key={`out-${i}`}
          x={340 + i * 185}
          y={365}
          w={150}
          h={95}
          label={bit}
          hotWindows={(i === 3) ? [{ since: 7.0 }] : []}
          time={time}
          start={4.4 + i * 0.45}
          labelSize={48}
        />
      ))}
      <StageText y={532} time={time} start={5.4} size={32} color={C.blue}>
        spare 1s first, zeros middle, saved 1 last
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Odd needs a final 1; largest puts the spare 1s first.</Caption>
      <Caption time={time} showStart={9.2}>Front the spare 1s, then zeros, then the saved tail 1.</Caption>
    </Stage>
  );
}
