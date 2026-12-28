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

/** Client-side Manim recreation for LeetCode #3222 (11.8s). */
export function CoinGameLastMoveScene({ time }: ManimSceneProps) {
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Coin Game: Who Makes the Last Move?</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: Alice</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        x = 2 (75-coins), y = 7 (10-coins) — target 115
      </StageText>
      <Box x={180} y={225} w={210} h={110} label="2" sub="75-coins" hotWindows={[{ since: 3.0, until: 4.4 }]} time={time} start={1.2} labelSize={48} />
      <Box x={535} y={225} w={210} h={110} label="7" sub="10-coins" hotWindows={[{ since: 4.4, until: 5.8 }]} time={time} start={1.5} labelSize={48} />
      <Box x={890} y={225} w={210} h={110} label="1" sub="turns" hotWindows={[{ since: 5.8 }]} time={time} start={1.8} labelSize={48} />
      <StageText y={410} time={time} start={3.0} dimAt={4.4} size={32}>
        only way to make 115: 1 x 75 + 4 x 10
      </StageText>
      <StageText y={454} time={time} start={4.4} dimAt={5.8} size={32}>
        turns = min(2, 7 / 4) = min(2, 1) = 1
      </StageText>
      <StageText y={498} time={time} start={5.8} dimAt={7.2} size={32}>
        1 is odd — Alice makes the last move
      </StageText>
      <StageText y={542} time={time} start={7.2} size={32} color={C.blue}>
        Bob has no move left: Alice wins
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Every turn is forced: one 75 and four 10s.</Caption>
      <Caption time={time} showStart={9.2}>Odd turns means the first player goes last.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3200 (11.7s). */
export function TallestTriangleScene({ time }: ManimSceneProps) {
  const rows = [
    { label: '1B', sub: 'row 1' },
    { label: '2R', sub: 'row 2' },
    { label: '3B', sub: 'row 3' },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Tallest Triangle You Can Build</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: height 3</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        red = 2, blue = 4 — try each starting color
      </StageText>
      {rows.map((row, i) => (
        <Box
          key={row.label}
          x={265 + i * 250}
          y={225}
          w={180}
          h={110}
          label={row.label}
          sub={row.sub}
          hotWindows={(i === 0) ? [{ since: 4.4, until: 5.8 }] : (i === 1) ? [{ since: 5.8, until: 7.2 }] : (i === 2) ? [{ since: 7.2 }] : []}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={46}
        />
      ))}
      <StageText y={410} time={time} start={3.0} dimAt={4.4} size={32}>
        start red: row 3 needs 3 red, only 1 left
      </StageText>
      <StageText y={454} time={time} start={4.4} dimAt={5.8} size={32}>
        start blue: row 1 takes 1 blue, 3 left
      </StageText>
      <StageText y={498} time={time} start={5.8} dimAt={7.2} size={32}>
        row 2 takes 2 red — exactly the 2 red held
      </StageText>
      <StageText y={542} time={time} start={7.2} size={32} color={C.blue}>
        row 3 takes 3 blue: height 3 built
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Rows alternate color, so the start color matters.</Caption>
      <Caption time={time} showStart={9.2}>Simulate both starts, keep the taller build.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3248 (11.8s). */
export function SnakeThroughMatrixScene({ time }: ManimSceneProps) {
  const cells = [
    { label: '0', x: 475, y: 215 },
    { label: '1', x: 655, y: 215 },
    { label: '2', x: 475, y: 335 },
    { label: '3', x: 655, y: 335 },
  ];
  const hotLabel = time >= 5.8 ? '3' : time >= 4.4 ? '1' : time >= 3.0 ? '0' : '';
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Snake Through the Matrix</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 3</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        n = 2 — commands RIGHT, then DOWN
      </StageText>
      {cells.map((cell, i) => (
        <Box
          key={cell.label}
          x={cell.x}
          y={cell.y}
          w={150}
          h={100}
          label={cell.label}
          hot={hotLabel === cell.label}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={512} time={time} start={3.0} dimAt={4.4} size={32}>
        start at (0,0) — value 0
      </StageText>
      <StageText y={556} time={time} start={4.4} dimAt={5.8} size={32}>
        RIGHT to (0,1) — row 0, col 1
      </StageText>
      <StageText y={600} time={time} start={5.8} size={32} color={C.blue}>
        DOWN to (1,1): value 1 x 2 + 1 = 3
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Track only row and col — no grid needed.</Caption>
      <Caption time={time} showStart={9.2}>Final value is row times n plus col.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3264 (11.6s). */
export function MultiplySmallestScene({ time }: ManimSceneProps) {
  const values = ['2', '1', '3', '5', '6'];
  const hotIndex = time >= 7.2 ? 2 : time >= 5.8 ? 1 : time >= 4.4 ? 0 : time >= 3.0 ? 1 : -1;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Multiply the Smallest, K Times</StageTitle>
      <AnswerLine time={time} start={9.6}>Answer: [8,4,6,5,6]</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        [2,1,3,5,6], k = 5, x2 — first minimum each round
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={100}
          label={value}
          hot={hotIndex === i}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={400} time={time} start={3.0} dimAt={4.4} size={32}>
        round 1: min 1 at index 1 becomes 2
      </StageText>
      <StageText y={444} time={time} start={4.4} dimAt={5.8} size={32}>
        round 2: first min 2 at index 0 becomes 4
      </StageText>
      <StageText y={488} time={time} start={5.8} dimAt={7.2} size={32}>
        round 3: min 2 at index 1 becomes 4
      </StageText>
      <StageText y={532} time={time} start={7.2} dimAt={8.4} size={32}>
        round 4: min 3 at index 2 becomes 6
      </StageText>
      <StageText y={576} time={time} start={8.4} size={32} color={C.blue}>
        round 5: first min 4 at index 0 becomes 8
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.6}>Strict less-than keeps the first minimum.</Caption>
      <Caption time={time} showStart={9.6}>Rescan every round: the minimum moves.</Caption>
    </Stage>
  );
}
