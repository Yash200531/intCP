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

/** Client-side Manim recreation for LeetCode #3206 (11.6s). */
export function AlternatingLightsScene({ time }: ManimSceneProps) {
  const values = ['0', '1', '0', '0', '1'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Alternating Lights in a Circle</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 3 groups</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        colors = [0,1,0,0,1] — every middle on the circle
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={100}
          label={value}
          hot={(i <= 2 && time >= 3.0 && time < 4.4) || (time >= 5.8 && time < 7.2 && (i >= 3 || i === 0)) || (time >= 7.2 && (i === 4 || i === 0 || i === 1))}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={400} time={time} start={3.0} dimAt={4.4} size={32}>
        (0,1,0) alternates — count = 1
      </StageText>
      <StageText y={444} time={time} start={4.4} dimAt={5.8} size={32}>
        (1,0,0) and (0,0,1): equal neighbours fail
      </StageText>
      <StageText y={488} time={time} start={5.8} dimAt={7.2} size={32}>
        wrap: (0,1,0) through index 0 — count = 2
      </StageText>
      <StageText y={532} time={time} start={7.2} size={32} color={C.blue}>
        wrap: (1,0,1) through the start — answer 3
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>The middle must differ from both neighbours.</Caption>
      <Caption time={time} showStart={9.2}>On a circle, the end triples wrap to the start.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3194 (11.8s). */
export function PairTheEndsScene({ time }: ManimSceneProps) {
  const values = ['1', '3', '4', '4', '7', '8', '13', '15'];
  const pairIdx = time >= 7.2 ? 3 : time >= 5.8 ? 2 : time >= 4.4 ? 1 : time >= 3.0 ? 0 : -1;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Pair the Ends, Keep the Smallest Average</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 5.5</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        sorted [1,3,4,4,7,8,13,15] — pair the ends inward
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={72 + i * 145}
          y={225}
          w={120}
          h={100}
          label={value}
          hot={pairIdx >= 0 && (i === pairIdx || i === 7 - pairIdx)}
          time={time}
          start={1.2 + i * 0.22}
          labelSize={40}
        />
      ))}
      <StageText y={400} time={time} start={3.0} dimAt={4.4} size={32}>
        pair 1 + 15 = 16, average 8
      </StageText>
      <StageText y={444} time={time} start={4.4} dimAt={5.8} size={32}>
        pair 3 + 13 = 16, average 8
      </StageText>
      <StageText y={488} time={time} start={5.8} dimAt={7.2} size={32}>
        pair 4 + 8 = 12, average 6
      </StageText>
      <StageText y={532} time={time} start={7.2} size={32} color={C.blue}>
        pair 4 + 7 = 11, average 5.5 — the smallest
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>After sorting, each round just pairs the two ends.</Caption>
      <Caption time={time} showStart={9.2}>Keep the smallest average seen on the way in.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3190 (11.5s). */
export function OneStepDivisibleScene({ time }: ManimSceneProps) {
  const values = [
    { label: '1', sub: 'rem 1' },
    { label: '2', sub: 'rem 2' },
    { label: '3', sub: 'rem 0' },
    { label: '4', sub: 'rem 1' },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>One Step to Divisible by Three</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 3 operations</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [1,2,3,4] — only the remainder decides
      </StageText>
      {values.map((entry, i) => (
        <Box
          key={`${entry.label}-${i}`}
          x={195 + i * 235}
          y={225}
          w={180}
          h={110}
          label={entry.label}
          sub={entry.sub}
          hotWindows={(i === 0) ? [{ since: 3.0, until: 4.4 }] : (i === 1) ? [{ since: 4.4, until: 5.8 }] : (i === 2) ? [{ since: 5.8, until: 7.2 }] : (i === 3) ? [{ since: 7.2 }] : []}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={46}
        />
      ))}
      <StageText y={410} time={time} start={3.0} dimAt={4.4} size={32}>
        1 % 3 = 1 — step down to 0, cost 1
      </StageText>
      <StageText y={454} time={time} start={4.4} dimAt={5.8} size={32}>
        2 % 3 = 2 — step up to 3, cost 1
      </StageText>
      <StageText y={498} time={time} start={5.8} dimAt={7.2} size={32}>
        3 % 3 = 0 — already divisible, cost 0
      </StageText>
      <StageText y={542} time={time} start={7.2} size={32} color={C.blue}>
        4 % 3 = 1 — step down to 3: total 3
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Remainder 1 steps down, remainder 2 steps up.</Caption>
      <Caption time={time} showStart={9.2}>Every non-multiple is one short step away.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3162 (11.8s). */
export function GoodPairsScene({ time }: ManimSceneProps) {
  const values = ['1', '3', '4'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Good Pairs Across Two Arrays</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 5 good pairs</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums1 = [1,3,4], nums2 = [1,3,4], k = 1
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={265 + i * 250}
          y={225}
          w={180}
          h={100}
          label={value}
          hotWindows={(i === 0) ? [{ since: 3.0, until: 4.4 }] : (i === 1) ? [{ since: 4.4, until: 5.8 }] : (i === 2) ? [{ since: 5.8 }] : []}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={400} time={time} start={3.0} dimAt={4.4} size={32}>
        a = 1: divisible by 1 only — good = 1
      </StageText>
      <StageText y={444} time={time} start={4.4} dimAt={5.8} size={32}>
        a = 3: divisible by 1 and 3 — good = 3
      </StageText>
      <StageText y={488} time={time} start={5.8} dimAt={7.2} size={32}>
        a = 4: divisible by 1 and 4 — good = 5
      </StageText>
      <StageText y={532} time={time} start={7.2} size={32} color={C.blue}>
        pairs (0,0) (1,0) (1,1) (2,0) (2,2)
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Test every pair against nums2 times k.</Caption>
      <Caption time={time} showStart={9.2}>Small arrays: checking all pairs is the plan.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3178 (11.7s). */
export function BouncingBallScene({ time }: ManimSceneProps) {
  const values = ['0', '1', '2'];
  const holder = time >= 7.2 ? 1 : time >= 5.8 ? 0 : time >= 4.4 ? 2 : time >= 3.0 ? 0 : -1;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Bouncing Ball in a Queue</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: child 1</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        n = 3, k = 5 — period = 2 × (3 − 1) = 4
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={385 + i * 185}
          y={225}
          w={150}
          h={100}
          label={value}
          hot={holder === i}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={48}
        />
      ))}
      <StageText y={400} time={time} start={3.0} dimAt={4.4} size={32}>
        t = 0: child 0 — the ball moves right
      </StageText>
      <StageText y={444} time={time} start={4.4} dimAt={5.8} size={32}>
        t = 2: child 2 — bounce, direction reverses
      </StageText>
      <StageText y={488} time={time} start={5.8} dimAt={7.2} size={32}>
        t = 4: child 0 again — one full period
      </StageText>
      <StageText y={532} time={time} start={7.2} size={32} color={C.blue}>
        t = 5, step 5 % 4 = 1: child 1 holds it
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>The ball bounces between the two ends.</Caption>
      <Caption time={time} showStart={9.2}>Reduce k by the round-trip period first.</Caption>
    </Stage>
  );
}
