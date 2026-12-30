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


/** Client-side Manim recreation for LeetCode #3349 (11.8s). */
export function TwinIncreasingBlocksScene({ time }: ManimSceneProps) {
  const values = ['2', '5', '7', '8', '9', '2', '3', '4'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Twin Increasing Blocks</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: true</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [2,5,7,8,9,2,3,4], k = 3
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={140 + i * 135}
          y={225}
          w={118}
          h={100}
          label={value}
          hotWindows={i >= 2 && i <= 4 ? [{ since: 3.0, until: 5.8 }] : i >= 5 ? [{ since: 5.8 }] : []}
          time={time}
          start={1.2 + i * 0.25}
          labelSize={44}
        />
      ))}
      <StageText y={400} time={time} start={3.0} dimAt={5.8} size={32}>
        block one: 7, 8, 9 — strictly increasing
      </StageText>
      <StageText y={444} time={time} start={5.8} dimAt={7.2} size={32}>
        block two right beside it: 2, 3, 4
      </StageText>
      <StageText y={488} time={time} start={7.2} size={32} color={C.blue}>
        previous run 5, current run 3 — both reach k
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Count runs, not windows: the seam step is free.</Caption>
      <Caption time={time} showStart={9.2}>Last 3 of the old run, first 3 of the new.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3354 (11.8s). */
export function BouncingZeroCounterScene({ time }: ManimSceneProps) {
  const values = ['1', '0', '2', '0', '3'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>The Bouncing Zero Counter</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 2</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [1,0,2,0,3] — total 6, starts only on zeros
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={105}
          label={value}
          hotWindows={i === 1 ? [{ since: 3.0, until: 4.4 }] : i === 3 ? [{ since: 4.4 }] : []}
          time={time}
          start={1.2 + i * 0.25}
          labelSize={48}
        />
      ))}
      <StageText y={405} time={time} start={3.0} dimAt={4.4} size={32}>
        index 1: left 1 vs right 5 — gap 4, no choices
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        index 3: left 3 vs right 3 — exactly equal
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7.2} size={32}>
        equal sides work in both directions (+2)
      </StageText>
      <StageText y={537} time={time} start={7.2} size={32} color={C.blue}>
        only index 3 balances, so the answer is 2
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Left sum vs right sum decides each zero.</Caption>
      <Caption time={time} showStart={9.2}>Equal: +2. Gap of 1: +1. Wider: +0.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3360 (11.8s). */
export function TenDownToOneScene({ time }: ManimSceneProps) {
  const takes = [
    { label: '10', sub: 'Alice takes' },
    { label: '9', sub: 'Bob needs' },
    { label: '2', sub: 'stones left' },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Ten Down to One</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: true</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        n = 12 — takes go 10, 9, 8, down to 1
      </StageText>
      {takes.map((take, i) => (
        <Box
          key={take.label}
          x={265 + i * 250}
          y={225}
          w={210}
          h={110}
          label={take.label}
          sub={take.sub}
          hotWindows={i === 0 ? [{ since: 3.0, until: 4.4 }] : i === 1 ? [{ since: 4.4, until: 5.8 }] : [{ since: 5.8 }]}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={410} time={time} start={3.0} dimAt={4.4} size={32}>
        Alice must take exactly 10 — pile 12 becomes 2
      </StageText>
      <StageText y={454} time={time} start={4.4} dimAt={5.8} size={32}>
        Bob needs 9, but only 2 stones remain
      </StageText>
      <StageText y={498} time={time} start={5.8} dimAt={7.2} size={32}>
        Bob cannot move, so he loses
      </StageText>
      <StageText y={542} time={time} start={7.2} size={32} color={C.blue}>
        the stuck player loses — Alice wins
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Every move size is forced: 10, 9, 8, ...</Caption>
      <Caption time={time} showStart={9.2}>The player who cannot pay the take loses.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3370 (11.8s). */
export function NextAllOnesNumberScene({ time }: ManimSceneProps) {
  const candidates = [
    { label: '1', sub: '1' },
    { label: '3', sub: '11' },
    { label: '7', sub: '111' },
    { label: '15', sub: '1111' },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Next All-Ones Number</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 15</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        n = 10 — all-ones numbers are 2^p - 1: 1, 3, 7, 15
      </StageText>
      {candidates.map((candidate, i) => (
        <Box
          key={candidate.label}
          x={155 + i * 260}
          y={225}
          w={220}
          h={110}
          label={candidate.label}
          sub={candidate.sub}
          hotWindows={i === 3 ? [{ since: 5.8 }] : []}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={410} time={time} start={3.0} dimAt={4.4} size={32}>
        1, 3 and 7 in binary are 1, 11 and 111
      </StageText>
      <StageText y={454} time={time} start={4.4} dimAt={5.8} size={32}>
        all three are still below n = 10
      </StageText>
      <StageText y={498} time={time} start={5.8} dimAt={7.2} size={32}>
        15 is 1111 — every bit set, and it reaches n
      </StageText>
      <StageText y={542} time={time} start={7.2} size={32} color={C.blue}>
        smallest all-ones number at least n
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>All-ones numbers are 2^p - 1.</Caption>
      <Caption time={time} showStart={9.2}>Grow the power of two, then subtract one.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #2053 (11.8s). */
export function KthLonelyStringScene({ time }: ManimSceneProps) {
  const cells = [
    { label: 'd', sub: 'x1' },
    { label: 'b', sub: 'x2' },
    { label: 'c', sub: 'x2' },
    { label: 'b', sub: 'x2' },
    { label: 'c', sub: 'x2' },
    { label: 'a', sub: 'x1' },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>The Kth Lonely String</StageTitle>
      <AnswerLine time={time} start={9.2} size={40}>Answer: &quot;a&quot;</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        arr = [d, b, c, b, c, a], k = 2
      </StageText>
      {cells.map((cell, i) => (
        <Box
          key={`${cell.label}-${i}`}
          x={140 + i * 168}
          y={225}
          w={150}
          h={105}
          label={cell.label}
          sub={cell.sub}
          hotWindows={i === 0 ? [{ since: 3.0, until: 4.4 }] : i === 2 ? [{ since: 4.4, until: 5.8 }] : i === 5 ? [{ since: 5.8 }] : []}
          time={time}
          start={1.2 + i * 0.25}
          labelSize={48}
        />
      ))}
      <StageText y={405} time={time} start={3.0} dimAt={4.4} size={32}>
        count first: d x1, b x2, c x2, a x1
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        scan in order: d is the 1st distinct string
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7.2} size={32}>
        a is the 2nd distinct — k = 2 is spent
      </StageText>
      <StageText y={537} time={time} start={7.2} size={32} color={C.blue}>
        k reaches 0 at a, so return &quot;a&quot;
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Count first: exactly once is global knowledge.</Caption>
      <Caption time={time} showStart={9.2}>Then scan in array order for the kth one.</Caption>
    </Stage>
  );
}
