'use client';

import { AnswerLine, Caption, Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, pulse, seg } from '../sceneUtils';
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

/** Client-side Manim recreation for LeetCode #3024 (11.6s). */
export function ThreeSidesOneTriangleScene({ time }: ManimSceneProps) {
  const sides = ['3', '4', '5'];
  const checks = [
    { text: '3 + 4 = 7 > 5', at: 3.0 },
    { text: '3 + 5 = 8 > 4', at: 4.2 },
    { text: '4 + 5 = 9 > 3', at: 5.4 },
  ];
  const verdict = time >= 6.6;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Three Sides, One Triangle</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: scalene</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={6.6} size={31} color={C.grey}>
        sides = [3, 4, 5] — every pair must beat the third side
      </StageText>
      {sides.map((side, i) => (
        <Box
          key={side}
          x={340 + i * 207}
          y={225}
          w={185}
          h={92}
          label={side}
          hot={verdict}
          time={time}
          start={1.2 + i * 0.35}
          labelSize={46}
        />
      ))}
      {checks.map((check, i) => (
        <StageText key={check.text} y={385 + i * 42} time={time} start={check.at} size={32} color={C.white}>
          {check.text + '  ✓'}
        </StageText>
      ))}
      <StageText y={535} time={time} start={6.6} size={34} color={C.blue}>
        triangle closes — no two sides are equal
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Add each pair of sides and check it beats the remaining side.</Caption>
      <Caption time={time} showStart={9.2}>All checks pass and no sides match, so it is scalene.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #2965 (11.8s). */
export function DoubleAndMissingNumberScene({ time }: ManimSceneProps) {
  const cells = [
    { v: '1', x: 435, y: 225 },
    { v: '3', x: 675, y: 225 },
    { v: '2', x: 435, y: 350 },
    { v: '2', x: 675, y: 350 },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Double and Missing Number</StageTitle>
      <AnswerLine time={time} start={9.2} size={38}>[repeated, missing] = [2, 4]</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={5.4} size={30} color={C.grey}>
        {'grid = [[1, 3], [2, 2]] — one value twice, one missing'}
      </StageText>
      {cells.map((cell, i) => (
        <Box
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          w={170}
          h={105}
          label={cell.v}
          hotWindows={(cell.v === '2' && cell.x === 675) ? [{ since: 4.8 }] : []}
          time={time}
          start={1.2 + i * 0.35}
          labelSize={48}
        />
      ))}
      <StageText y={514} time={time} start={5.4} dimAt={6.8} size={33} color={C.blue}>
        second 2 was already marked — repeated = 2
      </StageText>
      <StageText y={556} time={time} start={6.8} size={33} color={C.blue}>
        4 was never marked — missing = 4
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Mark each value as seen while scanning the grid.</Caption>
      <Caption time={time} showStart={9.2}>The double is repeated, the unmarked one is missing.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #2942 (11.5s). */
export function WordsHoldingTheLetterScene({ time }: ManimSceneProps) {
  const words = ['abc', 'bcd', 'aaaa', 'cbc'];
  const hits = [3.2, 4.4, 5.0, 6.2];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Words Holding the Letter</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: [0, 2]</AnswerLine>
      <Box x={70} y={118} w={180} h={62} label='x = "a"' time={time} start={1.0} labelSize={30} />
      <StageText y={178} time={time} start={0.8} dimAt={6.4} size={31} color={C.grey}>
        {'words = ["abc", "bcd", "aaaa", "cbc"]'}
      </StageText>
      {words.map((word, i) => (
        <g key={word}>
          <Box
            x={155 + i * 250}
            y={225}
            w={220}
            h={100}
            label={word}
            hot={(i === 0 && time >= hits[0]) || (i === 2 && time >= hits[2])}
            time={time}
            start={1.2 + i * 0.35}
            labelSize={40}
          />
          <StageText x={265 + i * 250} y={372} time={time} start={hits[i]} size={29} color={(i === 0 || i === 2) ? C.blue : C.grey}>
            {(i === 0 || i === 2) ? `index ${i} ✓` : `index ${i} — no a`}
          </StageText>
        </g>
      ))}
      <StageText y={478} time={time} start={6.4} size={34} color={C.blue}>
        abc and aaaa hold the letter a
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Search each word for x, then record its index.</Caption>
      <Caption time={time} showStart={9.2}>Only indices 0 and 2 contain the letter.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #2810 (12.0s). */
export function KeyboardThatReversesScene({ time }: ManimSceneProps) {
  const screen = time < 2.2 ? 's' : time < 3.0 ? 'st' : time < 4.6 ? 'str' : time < 7.2 ? 'rts' : time < 7.9 ? 'rtsn' : 'rtsng';
  const flipped = time >= 4.6;
  const flipPulse = pulse(time, 4.6, 7.2) > 0;
  const keys = ['s', 't', 'r', 'i', 'n', 'g'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Keyboard That Reverses</StageTitle>
      <AnswerLine time={time} start={9.2}>{"Answer: \"rtsng\""}</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={5} size={31} color={C.grey}>
        {'type "string" — the i key flips the whole screen'}
      </StageText>
      <Box x={240} y={225} w={800} h={130} label={screen} hot={flipped} time={time} start={1.2} labelSize={56} />
      {keys.map((key, i) => (
        <Box
          key={key}
          x={278 + i * 125}
          y={410}
          w={110}
          h={74}
          label={key}
          hot={key === 'i' && flipPulse}
          time={time}
          start={1.5 + i * 0.3}
          labelSize={40}
        />
      ))}
      <StageText y={548} time={time} start={5.0} size={34} color={C.blue}>
        {flipped ? 'i pressed: "str" becomes "rts"' : 'typing s, t, r onto the screen'}
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Replay the keystrokes: i reverses instead of typing.</Caption>
      <Caption time={time} showStart={9.2}>{'After the flip, n and g append: "rtsng".'}</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #672 (11.8s). */
export function FourButtonsLightsScene({ time }: ManimSceneProps) {
  const bulbs = ['1', '2', '3'];
  const patterns = [
    { text: 'button 1: off off off', at: 3.0 },
    { text: 'button 2: on off on', at: 4.4 },
    { text: 'button 3: off on off', at: 5.8 },
    { text: 'button 4: off on on', at: 7.2 },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Four Buttons, How Many Lights?</StageTitle>
      <AnswerLine time={time} start={9.2} size={40}>4 different patterns</AnswerLine>
      <StageText y={178} time={time} start={0.8} size={31} color={C.grey}>
        n = 3, presses = 1 — all bulbs start on
      </StageText>
      {bulbs.map((bulb, i) => (
        <Box
          key={bulb}
          x={370 + i * 185}
          y={225}
          w={160}
          h={100}
          label={bulb}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={46}
        />
      ))}
      {patterns.map((pattern, i) => (
        <StageText key={pattern.text} y={398 + i * 42} time={time} start={pattern.at} size={31} color={i === patterns.length - 1 && time >= pattern.at ? C.blue : C.white}>
          {pattern.text}
        </StageText>
      ))}
      <Caption time={time} showStart={2.4} hideStart={9.2}>Pressing one button once gives one pattern per button.</Caption>
      <Caption time={time} showStart={9.2}>All four patterns differ, so the answer is 4.</Caption>
    </Stage>
  );
}
