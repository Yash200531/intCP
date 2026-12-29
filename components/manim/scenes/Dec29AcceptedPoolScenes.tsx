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


/** Client-side Manim recreation for LeetCode #3270 (11.8s). */
export function SmallestDigitsKeyScene({ time }: ManimSceneProps) {
  const values = ['0001', '0010', '1000'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Smallest Digits Make the Key</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 0</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        num1 = 1, num2 = 10, num3 = 1000 — pad to four digits
      </StageText>
      {values.map((value, i) => (
        <Box
          key={value}
          x={265 + i * 250}
          y={225}
          w={210}
          h={110}
          label={value}
          hotWindows={i === 0 ? [{ since: 3.0, until: 4.4 }] : i === 1 ? [{ since: 4.4, until: 5.8 }] : [{ since: 5.8, until: 7.2 }]}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={44}
        />
      ))}
      <StageText y={410} time={time} start={3.0} dimAt={4.4} size={32}>
        column 1: min(0, 0, 1) = 0
      </StageText>
      <StageText y={454} time={time} start={4.4} dimAt={5.8} size={32}>
        column 2: min(0, 0, 0) = 0
      </StageText>
      <StageText y={498} time={time} start={5.8} dimAt={7.2} size={32}>
        column 3: min(0, 1, 0) = 0
      </StageText>
      <StageText y={542} time={time} start={7.2} size={32} color={C.blue}>
        column 4: min(1, 0, 0) = 0 — key 0000
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Pad first: every number gets four digits.</Caption>
      <Caption time={time} showStart={9.2}>Take the smallest digit in each column.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3280 (11.8s). */
export function DateTurnedToBinaryScene({ time }: ManimSceneProps) {
  const parts = [
    { label: '2080', sub: 'year' },
    { label: '02', sub: 'month' },
    { label: '29', sub: 'day' },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Date Turned to Binary</StageTitle>
      <AnswerLine time={time} start={9.2} size={38}>Answer: 100000100000-10-11101</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        date = 2080-02-29 — dashes fixed at positions 4 and 7
      </StageText>
      {parts.map((part, i) => (
        <Box
          key={part.label}
          x={265 + i * 250}
          y={225}
          w={200}
          h={110}
          label={part.label}
          sub={part.sub}
          hotWindows={i === 0 ? [{ since: 3.0, until: 4.4 }] : i === 1 ? [{ since: 4.4, until: 5.8 }] : [{ since: 5.8 }]}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={410} time={time} start={3.0} dimAt={4.4} size={32}>
        year 2080 becomes 100000100000
      </StageText>
      <StageText y={454} time={time} start={4.4} dimAt={5.8} size={32}>
        month 02 becomes 2, then 10
      </StageText>
      <StageText y={498} time={time} start={5.8} dimAt={7.2} size={32}>
        day 29 becomes 11101
      </StageText>
      <StageText y={542} time={time} start={7.2} size={32} color={C.blue}>
        join with dashes — no leading zeroes
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Slice at the fixed dashes, parse each piece.</Caption>
      <Caption time={time} showStart={9.2}>Parsing drops the leading zero in 02.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3314 (11.8s). */
export function SmallestBitwisePredecessorScene({ time }: ManimSceneProps) {
  const tries = [
    { label: '0', sub: '0|1 = 1' },
    { label: '1', sub: '1|2 = 3' },
    { label: '2', sub: '2|3 = 3' },
    { label: '3', sub: '3|4 = 7' },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Smallest Bitwise Predecessor</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 3 for target 7</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        target 7 — scan x upward from 0, first hit wins
      </StageText>
      {tries.map((t, i) => (
        <Box
          key={t.label}
          x={155 + i * 260}
          y={225}
          w={220}
          h={110}
          label={t.label}
          sub={t.sub}
          hotWindows={i === 3 ? [{ since: 5.8 }] : []}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={410} time={time} start={3.0} dimAt={4.4} size={32}>
        x = 0: 0 | 1 = 1, too small
      </StageText>
      <StageText y={454} time={time} start={4.4} dimAt={5.8} size={32}>
        x = 1 and 2 both give 3
      </StageText>
      <StageText y={498} time={time} start={5.8} dimAt={7.2} size={32}>
        x = 3: 3 | 4 = 7 — match
      </StageText>
      <StageText y={542} time={time} start={7.2} size={32} color={C.blue}>
        first hit scanning up is the minimum
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Targets are at most 1000: scanning is enough.</Caption>
      <Caption time={time} showStart={9.2}>No hit below the target means -1.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3340 (11.8s). */
export function EvenOddDigitBalanceScene({ time }: ManimSceneProps) {
  const digits = ['2', '4', '1', '2', '3'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Even-Odd Digit Balance</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: true</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        num = 24123 — indices 0 to 4, index 0 is even
      </StageText>
      {digits.map((digit, i) => (
        <Box
          key={`${digit}-${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={100}
          label={digit}
          hotWindows={i % 2 === 0 ? [{ since: 3.0, until: 4.4 }] : [{ since: 4.4, until: 5.8 }]}
          time={time}
          start={1.2 + i * 0.25}
          labelSize={48}
        />
      ))}
      <StageText y={400} time={time} start={3.0} dimAt={4.4} size={32}>
        even indices: 2 + 1 + 3 = 6
      </StageText>
      <StageText y={444} time={time} start={4.4} dimAt={5.8} size={32}>
        odd indices: 4 + 2 = 6
      </StageText>
      <StageText y={488} time={time} start={5.8} dimAt={7.2} size={32}>
        add evens, add odds, in one pass
      </StageText>
      <StageText y={532} time={time} start={7.2} size={32} color={C.blue}>
        6 == 6, so the string is balanced
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Parity of the index picks the pile.</Caption>
      <Caption time={time} showStart={9.2}>Equal sums at the end means balanced.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3964 (11.8s). */
export function LightsToCoverTheRoadScene({ time }: ManimSceneProps) {
  const cells = [
    { label: '0', sub: 'pos 0' },
    { label: '0', sub: 'pos 1' },
    { label: '0', sub: 'pos 2' },
    { label: '2', sub: 'pos 3' },
    { label: '0', sub: 'pos 4' },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Lights to Cover the Road</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 1</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        lights = [0,0,0,2,0] — bulb at 3 reaches 2 each way
      </StageText>
      {cells.map((cell, i) => (
        <Box
          key={`${cell.sub}-${cell.label}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={110}
          label={cell.label}
          sub={cell.sub}
          hotWindows={i === 3 ? [{ since: 3.0, until: 4.4 }] : i === 1 ? [{ since: 4.4 }] : []}
          time={time}
          start={1.2 + i * 0.25}
          labelSize={48}
        />
      ))}
      <StageText y={410} time={time} start={3.0} dimAt={4.4} size={32}>
        existing bulb lights positions 1 to 4
      </StageText>
      <StageText y={454} time={time} start={4.4} dimAt={5.8} size={32}>
        first dark spot is 0: place a bulb at 1
      </StageText>
      <StageText y={498} time={time} start={5.8} dimAt={7.2} size={32}>
        it lights 0, 1 and 2 — road is covered
      </StageText>
      <StageText y={542} time={time} start={7.2} size={32} color={C.blue}>
        one added bulb covers the whole gap
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Mark the light that already exists first.</Caption>
      <Caption time={time} showStart={9.2}>Then cover the first dark spot, farthest right.</Caption>
    </Stage>
  );
}
