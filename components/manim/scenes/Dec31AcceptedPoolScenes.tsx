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


interface NodeProps {
  cx: number;
  cy: number;
  r: number;
  label: string;
  sub?: string;
  subAbove?: boolean;
  hotWindows?: { since: number; until?: number }[];
  time: number;
  start: number;
}

function Node({ cx, cy, r, label, sub, subAbove = false, hotWindows, time, start }: NodeProps) {
  if (time < start) return null;
  const drawP = seg(time, start, start + 0.45);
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
    : 0;
  return (
    <g opacity={enterP} transform={`translate(0 ${12 * (1 - enterP)})`}>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        pathLength={100}
        strokeDasharray={100}
        strokeDashoffset={100 * (1 - drawP)}
        fill="#000000"
        stroke={lerpColor(C.grey, C.blue, hotP)}
        strokeWidth={2 + 3 * hotP}
      />
      <text
        x={cx}
        y={cy + 16}
        textAnchor="middle"
        fontSize={44}
        fontFamily={SERIF}
        fontWeight={hotP > 0.5 ? 700 : 400}
        fill={lerpColor(C.white, C.blue, hotP)}
        opacity={labelP}
      >
        {label}
      </text>
      {sub && (
        <text
          x={cx}
          y={subAbove ? cy - r - 14 : cy + r + 38}
          textAnchor="middle"
          fontSize={26}
          fontFamily={SERIF}
          fill={hotP > 0.5 ? C.blue : C.grey}
          opacity={labelP}
        >
          {sub}
        </text>
      )}
    </g>
  );
}

function Edge({
  x1,
  y1,
  x2,
  y2,
  hotWindows,
  time,
  start,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hotWindows?: { since: number; until?: number }[];
  time: number;
  start: number;
}) {
  if (time < start) return null;
  const drawP = seg(time, start, start + 0.5);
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
    : 0;
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      pathLength={100}
      strokeDasharray={100}
      strokeDashoffset={100 * (1 - drawP)}
      stroke={lerpColor(C.grey, C.blue, hotP)}
      strokeWidth={2 + 3 * hotP}
      opacity={enterP}
    />
  );
}

/** Client-side Manim recreation for LeetCode #3375 (11.8s). */
export function DistinctLayersDownToKScene({ time }: ManimSceneProps) {
  const values = ['5', '2', '5', '4', '5'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Distinct Layers Down to K</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 2</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [5,2,5,4,5], k = 2 — one op peels one layer
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={105}
          label={value}
          hotWindows={
            i === 0
              ? [{ since: 3.0, until: 5.8 }, { since: 5.8 }]
              : i === 3
                ? [{ since: 3.0 }]
                : i === 2 || i === 4
                  ? [{ since: 4.4 }]
                  : []
          }
          time={time}
          start={1.2 + i * 0.25}
          labelSize={48}
        />
      ))}
      <StageText y={405} time={time} start={3.0} dimAt={4.4} size={32}>
        distinct values above k: 5 and 4
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        copies travel together — the other 5s ride along
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7.2} size={32}>
        peel 5 to 4, then peel everything to 2
      </StageText>
      <StageText y={537} time={time} start={7.2} size={32} color={C.blue}>
        set &#123;5, 4&#125; has size 2 — two operations
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>One operation peels one distinct layer.</Caption>
      <Caption time={time} showStart={9.2}>Below k? Impossible. Above k? Count distinct.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3379 (11.8s). */
export function HopAroundTheCircleScene({ time }: ManimSceneProps) {
  const values = ['3', '-2', '1', '1'];
  const result = ['1', '1', '1', '3'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Hop Around the Circle</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: [1,1,1,3]</AnswerLine>
      <StageText y={168} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [3,-2,1,1] — every hop reads the original
      </StageText>
      <StageText x={55} y={262} time={time} start={1.0} size={28} color={C.grey} anchor="start">
        nums
      </StageText>
      <StageText x={55} y={397} time={time} start={1.0} size={28} color={C.grey} anchor="start">
        result
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`n${i}`}
          x={180 + i * 185}
          y={205}
          w={150}
          h={90}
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
          labelSize={44}
        />
      ))}
      {result.map((value, i) => (
        <Box
          key={`r${i}`}
          x={180 + i * 185}
          y={340}
          w={150}
          h={90}
          label={value}
          hotWindows={[{ since: 3.0 + i * 1.4 }]}
          time={time}
          start={3.0 + i * 1.4}
          labelSize={44}
        />
      ))}
      <StageText y={505} time={time} start={3.0} dimAt={4.4} size={32}>
        i=0 hops 3 right — lands on index 3, value 1
      </StageText>
      <StageText y={549} time={time} start={4.4} dimAt={5.8} size={32}>
        i=1 hops 2 left — wraps to index 3, value 1
      </StageText>
      <StageText y={593} time={time} start={5.8} dimAt={7.2} size={32}>
        i=2 hops 1 right to index 3 — value 1 again
      </StageText>
      <StageText y={637} time={time} start={7.2} size={32} color={C.blue}>
        i=3 hops 1 right, wraps to index 0 — value 3
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Landing spot: (i + hop) mod n.</Caption>
      <Caption time={time} showStart={9.2}>Negative landing? Add n once.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3386 (11.8s). */
export function SlowestButtonPressScene({ time }: ManimSceneProps) {
  const cells = [
    { label: '1', sub: 't=2' },
    { label: '2', sub: 't=5' },
    { label: '3', sub: 't=9' },
    { label: '1', sub: 't=15' },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Slowest Button Press</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 1</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        events = [[1,2],[2,5],[3,9],[1,15]] — gaps, not stamps
      </StageText>
      {cells.map((cell, i) => (
        <Box
          key={`${cell.label}-${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={105}
          label={cell.label}
          sub={cell.sub}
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
        first press: gap is its own timestamp, 2
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        button 2: 5 - 2 = 3 — new champion
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7.2} size={32}>
        button 3: 9 - 5 = 4 — champion again
      </StageText>
      <StageText y={537} time={time} start={7.2} size={32} color={C.blue}>
        button 1 again: 15 - 9 = 6, the longest gap
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Each press takes the gap since the previous press.</Caption>
      <Caption time={time} showStart={9.2}>Tie? The smallest button index wins.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3392 (11.8s). */
export function MiddleCountsDoubleScene({ time }: ManimSceneProps) {
  const values = ['1', '2', '1', '4', '1'];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>The Middle Counts Double</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 1</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        nums = [1,2,1,4,1] — ends doubled vs the middle
      </StageText>
      {values.map((value, i) => (
        <Box
          key={`${value}-${i}`}
          x={180 + i * 185}
          y={225}
          w={150}
          h={105}
          label={value}
          hotWindows={
            i <= 2
              ? [{ since: 3.0, until: 4.4 }]
              : i === 3
                ? [{ since: 4.4, until: 5.8 }, { since: 5.8 }]
                : [{ since: 5.8 }]
          }
          time={time}
          start={1.2 + i * 0.25}
          labelSize={48}
        />
      ))}
      <StageText y={405} time={time} start={3.0} dimAt={4.4} size={32}>
        window [1,2,1]: ends 2, doubled 4 — not 2
      </StageText>
      <StageText y={449} time={time} start={4.4} dimAt={5.8} size={32}>
        window [2,1,4]: ends 6, doubled 12 — not 1
      </StageText>
      <StageText y={493} time={time} start={5.8} dimAt={7.2} size={32}>
        window [1,4,1]: ends 2, doubled 4 — equals 4
      </StageText>
      <StageText y={537} time={time} start={7.2} size={32} color={C.blue}>
        one window passes — the answer is 1
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Fixed window of three: test the centre.</Caption>
      <Caption time={time} showStart={9.2}>2 x (ends) == middle. Doubling beats dividing.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #1791 (11.8s). */
export function StarCenterInTwoEdgesScene({ time }: ManimSceneProps) {
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Star Center in Two Edges</StageTitle>
      <AnswerLine time={time} start={9.2}>Answer: 2</AnswerLine>
      <StageText y={162} time={time} start={0.8} dimAt={3} size={31} color={C.grey}>
        edges = [[1,2],[2,3],[4,2]] — who is in every edge?
      </StageText>
      <Edge x1={270} y1={215} x2={640} y2={285} time={time} start={1.8} hotWindows={[{ since: 3.0, until: 4.4 }]} />
      <Edge x1={1010} y1={215} x2={640} y2={285} time={time} start={2.4} hotWindows={[{ since: 4.4, until: 5.8 }]} />
      <Edge x1={640} y1={285} x2={640} y2={465} time={time} start={3.0} />
      <Node cx={270} cy={215} r={54} label="1" time={time} start={1.4} hotWindows={[{ since: 3.0, until: 4.4 }]} />
      <Node cx={1010} cy={215} r={54} label="3" time={time} start={2.0} />
      <Node cx={640} cy={465} r={54} label="4" time={time} start={2.6} />
      <Node
        cx={640}
        cy={285}
        r={60}
        label="2"
        sub="in every edge"
        subAbove
        time={time}
        start={1.6}
        hotWindows={[{ since: 3.0 }]}
      />
      <StageText y={552} time={time} start={3.0} dimAt={4.4} size={32}>
        edges [1,2] and [2,3] share only node 2
      </StageText>
      <StageText y={596} time={time} start={4.4} dimAt={5.8} size={32}>
        leaves touch one edge — they can never be shared
      </StageText>
      <StageText y={640} time={time} start={5.8} size={32} color={C.blue}>
        the shared node of two edges is the center
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>The center is in every edge.</Caption>
      <Caption time={time} showStart={9.2}>Two edges are enough — ignore the rest.</Caption>
    </Stage>
  );
}
