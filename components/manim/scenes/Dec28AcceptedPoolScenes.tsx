'use client';

import { AnswerLine, Caption, Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, seg } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

interface BoxProps {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
  hot?: boolean;
  time: number;
  start: number;
  labelSize?: number;
}

function Box({ x, y, w, h, label, sub, hot = false, time, start, labelSize = 38 }: BoxProps) {
  const p = fadeIn(time, start, 0.45);
  if (p <= 0) return null;
  const labelY = sub ? y + h / 2 - 6 : y + h / 2 + labelSize * 0.36;
  return (
    <g opacity={p}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        fill={hot ? 'rgba(143,227,136,0.18)' : 'rgba(255,255,255,0.06)'}
        stroke={hot ? C.green : C.grey}
        strokeWidth={hot ? 5 : 2}
      />
      <text
        x={x + w / 2}
        y={labelY}
        textAnchor="middle"
        fontSize={labelSize}
        fontFamily={SERIF}
        fontWeight={hot ? 700 : 400}
        fill={hot ? C.green : C.white}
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
          fill={hot ? C.yellow : C.grey}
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
  size = 32,
  color = C.white,
  anchor = 'middle',
}: {
  x?: number;
  y: number;
  children: string;
  time: number;
  start: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
}) {
  const p = fadeIn(time, start, 0.45);
  if (p <= 0) return null;
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fontFamily={SERIF} fill={color} opacity={p}>
      {children}
    </text>
  );
}

/**
 * Pilot helpers restyled with adithya-s-k/manim_skill rules, scoped to the
 * Cyclic Shift Cipher scene only (the other four Dec 28 scenes keep the
 * original Box/StageText above until Yash judges this pilot):
 * DrawBorderThenFill box creation, FadeIn-with-shift step text, smooth
 * highlight transforms instead of instant swaps, progressive-disclosure
 * dimming of earlier steps, and a slower final reveal. All original
 * timings, copy and layouts are unchanged.
 */
interface SkillBoxProps {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
  hotWindows?: { since: number; until?: number }[];
  time: number;
  start: number;
  labelSize?: number;
}

function lerpColor(a: string, b: string, pp: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * pp)).join(',')})`;
}

function SkillBox({
  x,
  y,
  w,
  h,
  label,
  sub,
  hotWindows,
  time,
  start,
  labelSize = 38,
}: SkillBoxProps) {
  const pp = fadeIn(time, start, 0.45);
  if (pp <= 0) return null;
  // manim_skill creation-animations: DrawBorderThenFill — the border
  // draws on first (ShowCreation), then the fill fades in behind it.
  const drawP = seg(time, start, start + 0.4);
  const fillP = seg(time, start + 0.18, start + 0.55);
  const labelP = seg(time, start + 0.15, start + 0.5);
  const hotP = Math.max(
    0,
    ...(hotWindows ?? []).map(
      ({ since, until }) =>
        seg(time, since, since + 0.4) *
        (until === undefined ? 1 : 1 - seg(time, until, until + 0.4))
    )
  );
  const labelY = sub ? y + h / 2 - 6 : y + h / 2 + labelSize * 0.36;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        pathLength={100}
        strokeDasharray={100}
        strokeDashoffset={100 * (1 - drawP)}
        fill={lerpColor('#ffffff', C.green, hotP)}
        fillOpacity={(0.06 + 0.12 * hotP) * fillP}
        stroke={lerpColor(C.grey, C.green, hotP)}
        strokeWidth={2 + 3 * hotP}
      />
      <text
        x={x + w / 2}
        y={labelY}
        textAnchor="middle"
        fontSize={labelSize}
        fontFamily={SERIF}
        fontWeight={hotP > 0.5 ? 700 : 400}
        fill={lerpColor(C.white, C.green, hotP)}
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
          fill={lerpColor(C.grey, C.yellow, hotP)}
          opacity={labelP}
        >
          {sub}
        </text>
      )}
    </g>
  );
}

function SkillText({
  x = 640,
  y,
  children,
  time,
  start,
  size = 32,
  color = C.white,
  anchor = 'middle',
  dimAt,
  dur = 0.45,
}: {
  x?: number;
  y: number;
  children: string;
  time: number;
  start: number;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  dimAt?: number;
  dur?: number;
}) {
  const pp = fadeIn(time, start, dur);
  if (pp <= 0) return null;
  // manim_skill: FadeIn with shift=UP; earlier steps dim as the next
  // step takes focus (progressive disclosure).
  const dim =
    dimAt === undefined ? 1 : 1 - 0.55 * seg(time, dimAt + 0.3, dimAt + 0.9);
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={size}
      fontFamily={SERIF}
      fill={color}
      opacity={pp * dim}
      transform={`translate(0 ${14 * (1 - pp)})`}
    >
      {children}
    </text>
  );
}

/** Client-side Manim recreation for LeetCode #3210 (11.6s). */
export function CyclicShiftCipherScene({ time }: ManimSceneProps) {
  const values = ['d', 'a', 'r', 't'];
  // Read order is t, d, a, r — each box highlights as it is read.
  const hotWindows: ({ since: number; until?: number }[] | undefined)[] = [
    [{ since: 4.4, until: 5.8 }],
    [{ since: 5.8, until: 7.2 }],
    [{ since: 7.2 }],
    [{ since: 3.0, until: 4.4 }],
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Cyclic Shift Cipher</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: tdar</AnswerLine>
      <SkillText y={178} time={time} start={0.8} size={31} color={C.grey}>
        s = dart, k = 3 — read k ahead from the original
      </SkillText>
      {values.map((value, i) => (
        <SkillBox
          key={`${value}-${i}`}
          x={265 + i * 195}
          y={225}
          w={150}
          h={100}
          label={value}
          hotWindows={hotWindows[i]}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <SkillText y={400} time={time} start={3.0} size={32} dimAt={4.4}>
        i = 0 reads s[3] = t
      </SkillText>
      <SkillText y={444} time={time} start={4.4} size={32} dimAt={5.8}>
        i = 1 wraps to s[0] = d
      </SkillText>
      <SkillText y={488} time={time} start={5.8} size={32} dimAt={7.2}>
        i = 2 reads s[1] = a
      </SkillText>
      <SkillText y={532} time={time} start={7.2} size={32} color={C.green} dur={0.7}>
        i = 3 reads s[2] = r — output tdar
      </SkillText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Every letter is read from the original string.</Caption>
      <Caption time={time} showStart={9.2}>Modulo n wraps the read back to the start.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3222 (11.8s). */
export function CoinGameLastMoveScene({ time }: ManimSceneProps) {
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Coin Game: Who Makes the Last Move?</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: Alice</AnswerLine>
      <StageText y={178} time={time} start={0.8} size={31} color={C.grey}>
        x = 2 (75-coins), y = 7 (10-coins) — target 115
      </StageText>
      <Box x={180} y={225} w={210} h={110} label="2" sub="75-coins" hot={time >= 3.0 && time < 4.4} time={time} start={1.2} labelSize={48} />
      <Box x={535} y={225} w={210} h={110} label="7" sub="10-coins" hot={time >= 4.4 && time < 5.8} time={time} start={1.5} labelSize={48} />
      <Box x={890} y={225} w={210} h={110} label="1" sub="turns" hot={time >= 5.8} time={time} start={1.8} labelSize={48} />
      <StageText y={410} time={time} start={3.0} size={32}>
        only way to make 115: 1 x 75 + 4 x 10
      </StageText>
      <StageText y={454} time={time} start={4.4} size={32}>
        turns = min(2, 7 / 4) = min(2, 1) = 1
      </StageText>
      <StageText y={498} time={time} start={5.8} size={32}>
        1 is odd — Alice makes the last move
      </StageText>
      <StageText y={542} time={time} start={7.2} size={32} color={C.green}>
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
      <StageText y={178} time={time} start={0.8} size={31} color={C.grey}>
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
          hot={(i === 0 && time >= 4.4 && time < 5.8) || (i === 1 && time >= 5.8 && time < 7.2) || (i === 2 && time >= 7.2)}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={46}
        />
      ))}
      <StageText y={410} time={time} start={3.0} size={32}>
        start red: row 3 needs 3 red, only 1 left
      </StageText>
      <StageText y={454} time={time} start={4.4} size={32}>
        start blue: row 1 takes 1 blue, 3 left
      </StageText>
      <StageText y={498} time={time} start={5.8} size={32}>
        row 2 takes 2 red — exactly the 2 red held
      </StageText>
      <StageText y={542} time={time} start={7.2} size={32} color={C.green}>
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
      <StageText y={178} time={time} start={0.8} size={31} color={C.grey}>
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
      <StageText y={512} time={time} start={3.0} size={32}>
        start at (0,0) — value 0
      </StageText>
      <StageText y={556} time={time} start={4.4} size={32}>
        RIGHT to (0,1) — row 0, col 1
      </StageText>
      <StageText y={600} time={time} start={5.8} size={32} color={C.green}>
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
      <StageText y={178} time={time} start={0.8} size={31} color={C.grey}>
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
      <StageText y={400} time={time} start={3.0} size={32}>
        round 1: min 1 at index 1 becomes 2
      </StageText>
      <StageText y={444} time={time} start={4.4} size={32}>
        round 2: first min 2 at index 0 becomes 4
      </StageText>
      <StageText y={488} time={time} start={5.8} size={32}>
        round 3: min 2 at index 1 becomes 4
      </StageText>
      <StageText y={532} time={time} start={7.2} size={32}>
        round 4: min 3 at index 2 becomes 6
      </StageText>
      <StageText y={576} time={time} start={8.4} size={32} color={C.green}>
        round 5: first min 4 at index 0 becomes 8
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.6}>Strict less-than keeps the first minimum.</Caption>
      <Caption time={time} showStart={9.6}>Rescan every round: the minimum moves.</Caption>
    </Stage>
  );
}
