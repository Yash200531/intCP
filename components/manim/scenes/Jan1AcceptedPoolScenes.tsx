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


/** Client-side Manim recreation for LeetCode #3402 (11.8s). */
export function LiftEachColumnIntoOrderScene({ time }: ManimSceneProps) {
  const values = ['3', '1', '3', '0'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Lift Each Column Into Order</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 15</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        grid = [[3,2],[1,3],[3,4],[0,1]] — beat the cell above
      </StageText>
      <StageText x={55} y={290} time={time} start={1.0} size={28} color={C.grey} anchor="start">
        col 0
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`c${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={105}
          label={value}
          hotWindows={
            i === 0
              ? [{ since: 3.0, until: 4.4 }]
              : i === 1
                ? [{ since: 4.4, until: 5.8 }]
                : i === 2
                  ? [{ since: 5.8, until: 7.2 }]
                  : [{ since: 7.2 }]
          }
          time={time}
          start={1.2 + i * 0.25}
          labelSize={48}
        />
      ))}
      <StageText y={405} time={time} start={3.0} dimAt={4.4} size={32}>
        column 0: 3 stays — nothing above it
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        1 must beat 3: lift to 4 (+3)
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7.2} size={32}>
        3 must beat 4: lift to 5 (+2)
      </StageText>
      <StageText y={537} time={time} start={7.2} size={32} color={C.blue}>
        0 must beat 5: lift to 6 (+6) — 11 + 4 = 15
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Each cell must beat the one above it.</Caption>
      <Caption time={time} showStart={9.2}>Columns climb alone — lift, charge, write back.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3407 (11.8s). */
export function OneStarTwoAnchorsScene({ time }: ManimSceneProps) {
  const parts = [
    { label: 'ee', x: 220 },
    { label: '* = tcod', x: 530 },
    { label: 'e', x: 840 },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>One Star, Two Anchors</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: true</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        s = &quot;leetcode&quot;, p = &quot;ee*e&quot; — split at the star
      </StageText>
      {parts.map((part, i) => (
        <Box
          key={part.label}
          x={part.x}
          y={225}
          w={220}
          h={105}
          label={part.label}
          hotWindows={[
            { since: 3.0 + i * 1.4 },
          ]}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={36}
        />
      ))}
      <StageText y={405} time={time} start={3.0} dimAt={4.4} size={32}>
        left anchor &quot;ee&quot;, right anchor &quot;e&quot;
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        &quot;ee&quot; occurs at index 1 in s
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7.2} size={32}>
        &quot;e&quot; searched from index 3 — found at index 7
      </StageText>
      <StageText y={537} time={time} start={7.2} size={32} color={C.blue}>
        star covers &quot;tcod&quot;: substring &quot;eetcode&quot; matches
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>One star: two fixed anchors.</Caption>
      <Caption time={time} showStart={9.2}>Right anchor starts after the left one ends.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3411 (11.8s). */
export function WhenProductMeetsLcmScene({ time }: ManimSceneProps) {
  const values = ['1', '2', '1', '1', '1'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>When Product Meets LCM</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 5</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [1,2,1,2,1,1,1] — prod vs lcm × gcd
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`v${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={105}
          label={value}
          hotWindows={[{ since: 3.0 }]}
          time={time}
          start={1.2 + i * 0.25}
          labelSize={48}
        />
      ))}
      <StageText y={405} time={time} start={3.0} dimAt={4.4} size={32}>
        subarray [1,2,1,1,1]: prod = 2 — the 1s are free
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        gcd = 1 and lcm = 2
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7.2} size={32}>
        prod 2 == lcm × gcd = 2 × 1
      </StageText>
      <StageText y={537} time={time} start={7.2} size={32} color={C.blue}>
        no valid subarray is longer than 5
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>1s change nothing — they only extend.</Caption>
      <Caption time={time} showStart={9.2}>Past product 25,200 the window is dead.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3417 (11.8s). */
export function ZigzagEveryOtherSkippedScene({ time }: ManimSceneProps) {
  const rows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Zigzag, Every Other Skipped</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: [1,3,5,7,9]</AnswerLine>
      <StageText y={168} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        zigzag visit order: 1, 2, 3, 6, 5, 4, 7, 8, 9
      </StageText>
      {rows.map((row, r) =>
        row.map((value, c) => (
          <Box
            key={`${r}-${c}`}
            x={340 + c * 200}
            y={200 + r * 110}
            w={160}
            h={88}
            label={value}
            hotWindows={
              r === 0
                ? [{ since: 3.0, until: 4.4 }]
                : r === 1
                  ? [{ since: 4.4, until: 5.8 }]
                  : [{ since: 5.8 }]
            }
            time={time}
            start={1.2 + (r * 3 + c) * 0.18}
            labelSize={44}
          />
        ))
      )}
      <StageText y={545} time={time} start={3.0} dimAt={4.4} size={31}>
        row 0, left to right: keep 1, skip 2, keep 3
      </StageText>
      <StageText y={589} time={time} start={4.4} dimAt={5.8} size={31}>
        row 1, right to left: toggle still off — keep only 5
      </StageText>
      <StageText y={633} time={time} start={5.8} size={31} color={C.blue}>
        row 2: keep 7, skip 8, keep 9
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>The keep/skip toggle never resets per row.</Caption>
      <Caption time={time} showStart={9.2}>Take, skip, take — across the whole walk.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3423 (11.8s). */
export function AroundTheCircleBiggestJumpScene({ time }: ManimSceneProps) {
  const values = ['1', '2', '4'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Around the Circle, Biggest Jump</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 3</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [1,2,4] — the last and first are neighbours
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`n${i}`}
          x={320 + i * 220}
          y={225}
          w={170}
          h={105}
          label={value}
          hotWindows={
            i === 0
              ? [{ since: 3.0, until: 4.4 }, { since: 5.8 }]
              : i === 1
                ? [{ since: 4.4, until: 5.8 }]
                : [{ since: 5.8 }]
          }
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={405} time={time} start={3.0} dimAt={4.4} size={32}>
        |1 - 2| = 1
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        |2 - 4| = 2
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7.2} size={32}>
        wrap pair: |4 - 1| = 3 — the circle bites
      </StageText>
      <StageText y={537} time={time} start={7.2} size={32} color={C.blue}>
        biggest adjacent jump: 3
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>A circle of n has n adjacent pairs.</Caption>
      <Caption time={time} showStart={9.2}>(i + 1) mod n makes the wrap ordinary.</Caption>
    </Stage>
  );
}
