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

/** Client-side Manim recreation for LeetCode #2744 (11.8s). */
export function StringPairMirrorsScene({ time }: ManimSceneProps) {
  const words = ['cd', 'ac', 'dc', 'ca', 'zz'];
  const pair1 = time >= 4.6;
  const pair2 = time >= 6.8;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>String Pair Mirrors</StageTitle>
      <AnswerLine time={time} start={9.2}>2 pairs: cd-dc and ac-ca</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={1.6} size={31} color={C.grey}>
        {'words = ["cd", "ac", "dc", "ca", "zz"]'}
      </StageText>
      {words.map((word, i) => (
        <Box
          key={word}
          x={217 + i * 174}
          y={225}
          w={150}
          h={92}
          label={word}
          hot={(pair1 && (word === 'cd' || word === 'dc')) || (pair2 && (word === 'ac' || word === 'ca'))}
          time={time}
          start={1.2 + i * 0.35}
          labelSize={42}
        />
      ))}
      {pair1 && (
        <path d="M292 214 Q466 138 640 214" fill="none" stroke={C.blue} strokeWidth={4} opacity={fadeIn(time, 4.6, 0.4)} />
      )}
      {pair2 && (
        <path d="M466 214 Q640 176 814 214" fill="none" stroke={C.blue} strokeWidth={4} opacity={fadeIn(time, 6.8, 0.4)} />
      )}
      <StageText y={430} time={time} start={1.6} dimAt={2.2} size={34} color={C.white}>
        {time < 4.6 ? 'waiting = {cd, ac}' : time < 6.8 ? 'dc mirrors cd — pair 1' : 'pairs = 2 · zz is left waiting'}
      </StageText>
      <StageText y={485} time={time} start={2.2} size={28} color={C.grey}>
        a word leaves the waiting set when its mirror is used
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Keep each word waiting until its reversed partner appears.</Caption>
      <Caption time={time} showStart={9.2}>Removing the matched mirror prevents any word being used twice.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #2769 (11.6s). */
export function LiftBothEndsScene({ time }: ManimSceneProps) {
  const moved = time >= 4.2;
  const met = time >= 6.2;
  const pulseOn = pulse(time, 6.2, 9.0) > 0;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Lift Both Ends</StageTitle>
      <AnswerLine time={time} start={9.2}>Maximum achievable x: 6</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={2} size={31} color={C.grey}>
        one operation, t = 1: x down, num up
      </StageText>
      <Box x={150} y={245} w={250} h={118} label={moved ? 'x = 5' : 'x = 6'} hot={met} time={time} start={1.2} labelSize={44} />
      <Box x={880} y={245} w={250} h={118} label={moved ? 'num = 5' : 'num = 4'} hot={met} time={time} start={1.5} labelSize={40} />
      <line x1={410} y1={304} x2={505} y2={304} stroke={met ? C.blue : C.grey} strokeWidth={4} opacity={fadeIn(time, 2.0, 0.4)} markerEnd="url(#liftArrow)" />
      <line x1={870} y1={304} x2={775} y2={304} stroke={met ? C.blue : C.grey} strokeWidth={4} opacity={fadeIn(time, 2.3, 0.4)} markerEnd="url(#liftArrow)" />
      <defs>
        <marker id="liftArrow" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill={C.grey} />
        </marker>
      </defs>
      {met && (
        <g>
          <rect x={505} y={245} width={270} height={118} rx={14} fill="rgba(124,196,255,0.16)" stroke={pulseOn ? C.blue : C.blue} strokeWidth={5} opacity={fadeIn(time, 6.2, 0.4)} />
          <text x={640} y={318} textAnchor="middle" fontSize={42} fontFamily={SERIF} fontWeight={700} fill={C.blue} opacity={fadeIn(time, 6.2, 0.4)}>meet = 5</text>
        </g>
      )}
      <StageText y={455} time={time} start={2.0} dimAt={7.2} size={34} color={C.white}>
        answer = num + 2t
      </StageText>
      <StageText y={508} time={time} start={7.2} size={30} color={C.blue}>
        4 + 2·1 = 6 · and 3 + 2·2 = 7
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Decrease x while increasing num: the gap closes by 2 per operation.</Caption>
      <Caption time={time} showStart={9.2}>Use every operation, so starting x = num + 2t.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #2798 (11.5s). */
export function TargetHoursTallyScene({ time }: ManimSceneProps) {
  const hours = [0, 1, 2, 3, 4];
  const countStart = (h: number) => (h < 2 ? 3.4 + h * 0.6 : 4.8 + (h - 2) * 0.6);
  const countAt = (t: number) => (t < 4.8 ? 0 : t < 5.4 ? 1 : t < 6.0 ? 2 : 3);
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Target Hours Tally</StageTitle>
      <AnswerLine time={time} start={9.2}>Employees who met target: 3</AnswerLine>
      <Box x={1000} y={118} w={210} h={64} label="target = 2" time={time} start={1.0} labelSize={30} />
      {hours.map((h, i) => (
        <g key={h}>
          <Box
            x={217 + i * 174}
            y={250}
            w={150}
            h={100}
            label={String(h)}
            hot={h >= 2 && time >= countStart(h)}
            time={time}
            start={1.3 + i * 0.3}
            labelSize={46}
          />
          {time >= countStart(h) && (
            <text
              x={292 + i * 174}
              y={225}
              textAnchor="middle"
              fontSize={38}
              fontFamily={SERIF}
              fontWeight={700}
              fill={h >= 2 ? C.blue : C.red}
              opacity={fadeIn(time, countStart(h), 0.35)}
            >
              {h >= 2 ? '✓' : '✗'}
            </text>
          )}
        </g>
      ))}
      <StageText y={455} time={time} start={1.8} dimAt={2.4} size={40} color={C.white}>
        {`count = ${countAt(time)}`}
      </StageText>
      <StageText y={512} time={time} start={2.4} size={28} color={C.grey}>
        at least the target counts — equality is enough
      </StageText>
      <Caption time={time} showStart={2.4} hideStart={9.2}>Scan once and count every value that reaches the target.</Caption>
      <Caption time={time} showStart={9.2}>Hours 2, 3 and 4 pass, so the tally is 3.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #2843 (12.0s). */
export function HalfSumSymmetricIntegersScene({ time }: ManimSceneProps) {
  const items = [
    { n: '1203', eq: '1+2 = 0+3' },
    { n: '1212', eq: '1+2 = 1+2' },
    { n: '1221', eq: '1+2 = 2+1' },
    { n: '1230', eq: '1+2 = 3+0' },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={40}>Half-Sum Symmetric Integers</StageTitle>
      <AnswerLine time={time} start={9.4} size={38}>Symmetric: 1203, 1212, 1221, 1230</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={7.2} size={30} color={C.grey}>
        range 1200 to 1230 — compare each pair of halves
      </StageText>
      {items.map((item, i) => (
        <g key={item.n}>
          <Box
            x={155 + i * 250}
            y={225}
            w={220}
            h={108}
            label={item.n}
            hotWindows={[{ since: 6.8 }]}
            time={time}
            start={1.2 + i * 0.35}
            labelSize={46}
          />
          <StageText x={265 + i * 250} y={392} time={time} start={3.2 + i * 1.0} size={30} color={time >= 6.8 ? C.blue : C.blue}>
            {item.eq}
          </StageText>
        </g>
      ))}
      <StageText y={495} time={time} start={7.2} size={33} color={C.white}>
        each left half sums to 3 — each right half does too
      </StageText>
      <Caption time={time} showStart={2.6} hideStart={9.4}>Split 1203 into 12 and 03, then compare 1+2 with 0+3.</Caption>
      <Caption time={time} showStart={9.4}>Odd-length numbers cannot split into equal halves.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #2859 (11.8s). */
export function SetBitIndexSumScene({ time }: ManimSceneProps) {
  const cards = [
    { i: 0, bin: '0', val: '5', take: false },
    { i: 1, bin: '1', val: '10', take: true },
    { i: 2, bin: '10', val: '1', take: true },
    { i: 3, bin: '11', val: '5', take: false },
    { i: 4, bin: '100', val: '2', take: true },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Set-Bit Index Sum</StageTitle>
      <AnswerLine time={time} start={9.2}>Sum = 10 + 1 + 2 = 13</AnswerLine>
      <StageText y={178} time={time} start={0.8} dimAt={2.2} size={31} color={C.grey}>
        k = 1 — keep indices with exactly one set bit
      </StageText>
      {cards.map((card, index) => (
        <g key={card.i}>
          <Box
            x={92 + index * 224}
            y={225}
            w={200}
            h={205}
            label={`i = ${card.i}`}
            sub={`${card.bin} · ${card.val}`}
            hotWindows={(card.take) ? [{ since: 6.4 }] : []}
            time={time}
            start={1.2 + index * 0.35}
            labelSize={40}
          />
          {time >= 6.4 && (
            <text
              x={192 + index * 224}
              y={205}
              textAnchor="middle"
              fontSize={36}
              fontFamily={SERIF}
              fontWeight={700}
              fill={card.take ? C.blue : C.red}
              opacity={fadeIn(time, 6.4 + index * 0.15, 0.35)}
            >
              {card.take ? '✓' : '✗'}
            </text>
          )}
        </g>
      ))}
      <StageText y={478} time={time} start={2.2} dimAt={7.2} size={26} color={C.grey}>
        each card shows index binary · value
      </StageText>
      <StageText y={532} time={time} start={7.2} size={34} color={C.white}>
        kept values: 10 + 1 + 2
      </StageText>
      <Caption time={time} showStart={2.6} hideStart={9.2}>Count the 1 bits in the index, not in the value.</Caption>
      <Caption time={time} showStart={9.2}>Indices 1, 2 and 4 pass, so add 10 + 1 + 2.</Caption>
    </Stage>
  );
}
