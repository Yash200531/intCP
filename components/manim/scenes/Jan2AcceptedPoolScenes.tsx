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



/** Client-side Manim recreation for LeetCode #3427 (11.8s). */
export function EachWindowLooksBackScene({ time }: ManimSceneProps) {
  const values = ['2', '3', '1'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Each Window Looks Back</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 11</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [2,3,1] — start = max(0, i - nums[i])
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`w${i}`}
          x={340 + i * 200}
          y={225}
          w={160}
          h={105}
          label={value}
          sub={i === 0 ? 'start 0' : i === 1 ? 'start 0' : 'start 1'}
          hotWindows={
            i === 0
              ? [{ since: 3.0, until: 4.4 }]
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
        i=0: window [2] sums to 2
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        i=1: window [2,3] sums to 5
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7.2} size={32}>
        i=2: start=1, window [3,1] sums to 4
      </StageText>
      <StageText y={537} time={time} start={7.2} size={32} color={C.blue}>
        prefix sums: pref[i+1] - pref[start] — total 11
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Each value decides how far back its window reaches.</Caption>
      <Caption time={time} showStart={9.2}>Prefix sums make every window one subtraction.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3432 (11.8s). */
export function EvenTotalEverySplitCountsScene({ time }: ManimSceneProps) {
  const values = ['10', '10', '3', '7', '6'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Even Total, Every Split Counts</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 4</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [10,10,3,7,6] — total 36 is even
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`s${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={105}
          label={value}
          hotWindows={[{ since: 3.0 }]}
          time={time}
          start={1.2 + i * 0.25}
          labelSize={44}
        />
      ))}
      <StageText y={405} time={time} start={3.0} dimAt={4.4} size={32}>
        difference = 2L - total — parity is the total&apos;s
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        10|26=-16, 20|16=4 — both even
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7.2} size={32}>
        23|13=10, 30|6=24 — both even
      </StageText>
      <StageText y={537} time={time} start={7.2} size={32} color={C.blue}>
        even total: all n-1 = 4 splits count
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Odd total would mean zero splits.</Caption>
      <Caption time={time} showStart={9.2}>One parity check settles every split.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3438 (11.8s). */
export function AdjacentDigitsHonestCountsScene({ time }: ManimSceneProps) {
  const values = ['2', '5', '2', '3', '5', '3', '3'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Adjacent Digits, Honest Counts</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: &quot;23&quot;</AnswerLine>
      <StageText y={168} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        s = &quot;2523533&quot; — honest: 2 (x2) and 3 (x3)
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`d${i}`}
          x={120 + i * 145}
          y={210}
          w={120}
          h={100}
          label={value}
          hotWindows={
            i === 2
              ? [{ since: 3.0, until: 4.4 }]
              : i === 3
                ? [{ since: 4.4, until: 5.8 }]
                : []
          }
          time={time}
          start={1.2 + i * 0.2}
          labelSize={46}
        />
      ))}
      <StageText y={395} time={time} start={3.0} dimAt={4.4} size={32}>
        pairs &quot;25&quot;, &quot;52&quot;: 5 appears 2x, not 5 — dishonest
      </StageText>
      <StageText y={439} time={time} start={4.4} dimAt={5.8} size={32}>
        pair at index 2: digits differ
      </StageText>
      <StageText y={483} time={time} start={5.8} dimAt={7.2} size={32}>
        &quot;23&quot;: freq[2]=2 and freq[3]=3 — both honest
      </StageText>
      <StageText y={527} time={time} start={7.2} size={32} color={C.blue}>
        first valid pair left to right: &quot;23&quot;
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Count globally, then scan locally.</Caption>
      <Caption time={time} showStart={9.2}>Different digits, each count equal to its value.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3442 (11.8s). */
export function TallestOddSmallestEvenScene({ time }: ManimSceneProps) {
  const boxes = [
    { label: 'a=5', sub: 'odd', x: 240 },
    { label: 'b=2', sub: 'even', x: 530 },
    { label: 'c=1', sub: 'odd', x: 820 },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Tallest Odd, Smallest Even</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 3</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        s = &quot;aaaaabbc&quot; — a=5, b=2, c=1
      </StageText>
      {boxes.map((b, i) => (
        <Box
          key={b.label}
          x={b.x}
          y={225}
          w={220}
          h={115}
          label={b.label}
          sub={b.sub}
          hotWindows={[{ since: 3.0 + i * 1.4 }]}
          time={time}
          start={1.2 + i * 0.3}
          labelSize={40}
        />
      ))}
      <StageText y={415} time={time} start={3.0} dimAt={4.4} size={32}>
        max odd count: 5 (a beats c=1)
      </StageText>
      <StageText y={459} time={time} start={4.4} dimAt={5.8} size={32}>
        min even count: 2 (b, the only even)
      </StageText>
      <StageText y={503} time={time} start={5.8} dimAt={7.2} size={32}>
        choices are independent — parity classes rule
      </StageText>
      <StageText y={547} time={time} start={7.2} size={32} color={C.blue}>
        5 - 2 = 3
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Biggest odd minus smallest even.</Caption>
      <Caption time={time} showStart={9.2}>Absent letters (count 0) never enter either race.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3452 (11.8s). */
export function BiggerThanDistanceKScene({ time }: ManimSceneProps) {
  const values = ['1', '3', '2', '1', '5', '4'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Bigger Than Distance-k Neighbours</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 12</AnswerLine>
      <StageText y={168} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [1,3,2,1,5,4], k = 2 — beat both at distance 2
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`k${i}`}
          x={170 + i * 155}
          y={210}
          w={130}
          h={100}
          label={value}
          hotWindows={
            i === 1
              ? [{ since: 3.0, until: 4.4 }]
              : i === 4
                ? [{ since: 4.4, until: 5.8 }]
                : i === 5
                  ? [{ since: 5.8 }]
                  : []
          }
          time={time}
          start={1.2 + i * 0.2}
          labelSize={46}
        />
      ))}
      <StageText y={395} time={time} start={3.0} dimAt={4.4} size={32}>
        3 beats its only k-neighbour 1 — good
      </StageText>
      <StageText y={439} time={time} start={4.4} dimAt={5.8} size={32}>
        5 beats 2 and 4 — good
      </StageText>
      <StageText y={483} time={time} start={5.8} dimAt={7.2} size={32}>
        4 has no right k-neighbour; beats 1 — good
      </StageText>
      <StageText y={527} time={time} start={7.2} size={32} color={C.blue}>
        strictly greater wins: 3 + 5 + 4 = 12
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Missing neighbours abstain, ties fail.</Caption>
      <Caption time={time} showStart={9.2}>Two guarded comparisons per index.</Caption>
    </Stage>
  );
}
