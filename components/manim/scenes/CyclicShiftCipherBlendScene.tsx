'use client';

import { Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, seg } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

/**
 * Third Cyclic Shift Cipher cut: a blend of the two skills used for the
 * cuts above it, silent by design (no narration, no speechSynthesis).
 *
 * From adithya-s-k/manim_skill (as in the first cut): boxes are created
 * with DrawBorderThenFill (border draws on, then fill and label fade in),
 * headlines and output boxes enter with FadeIn + shift, highlights
 * transform smoothly between states instead of swapping instantly,
 * already-read letters progressively dim, and the final reveal is slower.
 *
 * From lispking/video-skills visual rules only (as in the second cut):
 * intro-core-summary structure, one derivation step per shot with at
 * most two main objects (source string, growing output), one consistent
 * main colour (blue) with the yellow accent reserved for the final
 * answer, 10-15% edge safe margins, stepwise reveals that replace the
 * previous headline instead of stacking, and slower pacing with
 * think-time between shots. The arrow transforms smoothly from the
 * previous shot's positions to the current shot's.
 *
 * The first (manim_skill) and second (lispking, narrated) embeds above
 * this one are untouched.
 */

const BLUE = C.blue;
const VALUES = ['d', 'a', 'r', 't'];
// Read order with k = 3: t, d, a, r -- source index for each shot.
const READ_ORDER = [3, 0, 1, 2];
const SHOT_STARTS = [3.4, 6.2, 9.0, 11.8];
const SUMMARY_START = 14.6;

function lerpColor(a: string, b: string, p: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * p)).join(',')})`;
}

/** Cross-fade window for one shot's headline: in with shift, hold, out. */
function shotOpacity(time: number, start: number, end: number) {
  return fadeIn(time, start, 0.5) * (1 - seg(time, end - 0.35, end));
}

/** Headline line for the current shot; rises as it fades in. */
function ShotText({
  y,
  children,
  time,
  start,
  end,
  size = 34,
  color = C.white,
}: {
  y: number;
  children: string;
  time: number;
  start: number;
  end: number;
  size?: number;
  color?: string;
}) {
  const p = shotOpacity(time, start, end);
  if (p <= 0.01) return null;
  return (
    <text
      x={640}
      y={y}
      textAnchor="middle"
      fontSize={size}
      fontFamily={SERIF}
      fontWeight={700}
      fill={color}
      opacity={p}
      transform={`translate(0 ${16 * (1 - p)})`}
    >
      {children}
    </text>
  );
}

/**
 * One source-letter box. Creation follows manim_skill's
 * DrawBorderThenFill: the border draws on first, then the fill fades in
 * and the label follows. The highlight is a smooth transform (colour,
 * stroke width and fill all lerp over the shot transition), and a box
 * that has already been read progressively dims after its shot.
 */
function BlendBox({
  x,
  y,
  w,
  h,
  label,
  time,
  start,
  hotSince,
  hotUntil,
  readShotStart,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  time: number;
  start: number;
  hotSince: number;
  hotUntil?: number;
  readShotStart?: number;
}) {
  if (time < start) return null;
  const drawP = seg(time, start, start + 0.55);
  const fillP = seg(time, start + 0.25, start + 0.75);
  const labelP = seg(time, start + 0.35, start + 0.8);
  // Smooth highlight transform: grey/white base lerps to blue while hot.
  const hotP =
    seg(time, hotSince, hotSince + 0.45) *
    (hotUntil === undefined ? 1 : 1 - seg(time, hotUntil, hotUntil + 0.45));
  // Progressive dimming once this letter has been read and a later
  // shot (or the summary) has taken focus.
  const dimP =
    readShotStart === undefined
      ? 0
      : seg(time, readShotStart + 2.9, readShotStart + 3.9);
  const opacity = 1 - 0.55 * dimP;
  return (
    <g opacity={opacity}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={16}
        pathLength={100}
        strokeDasharray={100}
        strokeDashoffset={100 * (1 - drawP)}
        fill={lerpColor('#ffffff', BLUE, hotP)}
        fillOpacity={(0.05 + 0.17 * hotP) * fillP}
        stroke={lerpColor(C.grey, BLUE, hotP)}
        strokeWidth={2 + 3 * hotP}
      />
      <text
        x={x + w / 2}
        y={y + h / 2 + 20}
        textAnchor="middle"
        fontSize={54}
        fontFamily={SERIF}
        fontWeight={hotP > 0.5 ? 700 : 400}
        fill={lerpColor(C.white, BLUE, hotP)}
        opacity={labelP}
      >
        {label}
      </text>
    </g>
  );
}

/** One output letter, rising into place as its shot lands. */
function OutputBox({
  x,
  y,
  w,
  h,
  label,
  time,
  start,
  hotSince,
  hotUntil,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  time: number;
  start: number;
  hotSince: number;
  hotUntil?: number;
}) {
  const p = fadeIn(time, start, 0.55);
  if (p <= 0) return null;
  const hotP =
    seg(time, hotSince, hotSince + 0.45) *
    (hotUntil === undefined ? 1 : 1 - seg(time, hotUntil, hotUntil + 0.45));
  // Finished output letters dim gently once the next shot takes focus,
  // except the current one; all return to full for the final reveal.
  const pastDim =
    hotUntil === undefined
      ? 1
      : 1 - 0.35 * seg(time, hotUntil + 0.2, hotUntil + 1.0);
  return (
    <g
      opacity={p * pastDim}
      transform={`translate(0 ${20 * (1 - p)})`}
    >
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        fill={lerpColor('#ffffff', BLUE, hotP)}
        fillOpacity={(0.07 + 0.16 * hotP) * p}
        stroke={lerpColor(BLUE, BLUE, hotP)}
        strokeWidth={2 + 2 * hotP}
      />
      <text
        x={x + w / 2}
        y={y + h / 2 + 17}
        textAnchor="middle"
        fontSize={46}
        fontFamily={SERIF}
        fontWeight={700}
        fill={C.white}
      >
        {label}
      </text>
    </g>
  );
}

/** Client-side Manim recreation for LeetCode #3210, blended cut (18.0s). */
export function CyclicShiftCipherBlendScene({ time }: ManimSceneProps) {
  const activeShot = SHOT_STARTS.reduce((acc, s, i) => (time >= s ? i : acc), -1);
  const summaryP = seg(time, SUMMARY_START, SUMMARY_START + 0.9);
  const arrowIn = activeShot >= 0 ? seg(time, SHOT_STARTS[activeShot], SHOT_STARTS[activeShot] + 0.45) : 0;

  // Smooth arrow transform: endpoints lerp from the previous shot's
  // source/output positions to the current shot's during the first
  // 0.45s of each shot, instead of jumping between shots.
  const srcPt = (shot: number) => ({ x: 280 + READ_ORDER[shot] * 210, y: 372 });
  const outPt = (shot: number) => ({ x: 400 + shot * 150, y: 452 });
  let arrow: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (activeShot >= 0 && summaryP < 0.5) {
    const morph = seg(time, SHOT_STARTS[activeShot], SHOT_STARTS[activeShot] + 0.45);
    const from = activeShot > 0 ? srcPt(activeShot - 1) : srcPt(activeShot);
    const to = srcPt(activeShot);
    const fromOut = activeShot > 0 ? outPt(activeShot - 1) : outPt(activeShot);
    const toOut = outPt(activeShot);
    arrow = {
      x1: from.x + (to.x - from.x) * morph,
      y1: from.y + (to.y - from.y) * morph,
      x2: fromOut.x + (toOut.x - fromOut.x) * morph,
      y2: fromOut.y + (toOut.y - fromOut.y) * morph,
    };
  }

  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Cyclic Shift Cipher</StageTitle>

      {/* Intro shot: the two starting facts, nothing else. */}
      <ShotText y={158} time={time} start={0.8} end={3.2} color={C.grey}>
        s = dart, k = 3
      </ShotText>
      <ShotText y={205} time={time} start={1.4} end={3.2} size={30}>
        Read every letter k places ahead.
      </ShotText>

      {/* Source string: inside the 10-15% safe margin (x 128..1152). */}
      {VALUES.map((value, i) => {
        const shotIdx = READ_ORDER.indexOf(i);
        return (
          <BlendBox
            key={`${value}-${i}`}
            x={200 + i * 210}
            y={250}
            w={160}
            h={110}
            label={value}
            time={time}
            start={1.2 + i * 0.35}
            hotSince={SHOT_STARTS[shotIdx]}
            hotUntil={SHOT_STARTS[shotIdx + 1]}
            readShotStart={SHOT_STARTS[shotIdx]}
          />
        );
      })}

      {/* Core shots: one step at a time, previous headline replaced. */}
      <ShotText y={158} time={time} start={SHOT_STARTS[0]} end={SHOT_STARTS[1]}>
        i = 0: look 3 ahead to t
      </ShotText>
      <ShotText y={158} time={time} start={SHOT_STARTS[1]} end={SHOT_STARTS[2]}>
        i = 1: past the end, wrap to d
      </ShotText>
      <ShotText y={158} time={time} start={SHOT_STARTS[2]} end={SHOT_STARTS[3]}>
        i = 2: read s[1] = a
      </ShotText>
      <ShotText y={158} time={time} start={SHOT_STARTS[3]} end={SUMMARY_START}>
        i = 3: read s[2] = r
      </ShotText>

      {/* Arrow from the active source box down to the output row,
          morphing smoothly between shots. */}
      {arrow && (
        <g opacity={arrowIn * (1 - seg(time, SUMMARY_START - 0.3, SUMMARY_START + 0.2))}>
          <line x1={arrow.x1} y1={arrow.y1} x2={arrow.x2} y2={arrow.y2} stroke={BLUE} strokeWidth={4} />
          <circle cx={arrow.x1} cy={arrow.y1} r={7} fill={BLUE} />
          <circle cx={arrow.x2} cy={arrow.y2} r={7} fill={BLUE} />
        </g>
      )}

      {/* Output row: the second main object, built letter by letter. */}
      <text
        x={200}
        y={512}
        fontSize={28}
        fontFamily={SERIF}
        fill={C.grey}
        opacity={fadeIn(time, 2.8, 0.5)}
      >
        output
      </text>
      {READ_ORDER.map((sourceIdx, shotIdx) => (
        <OutputBox
          key={shotIdx}
          x={340 + shotIdx * 150}
          y={458}
          w={120}
          h={88}
          label={VALUES[sourceIdx]}
          time={time}
          start={SHOT_STARTS[shotIdx] + 0.35}
          hotSince={SHOT_STARTS[shotIdx]}
          hotUntil={SHOT_STARTS[shotIdx + 1]}
        />
      ))}

      {/* Summary shot: the yellow accent appears only here, and the
          answer letters reveal one at a time (slower final reveal). */}
      {summaryP > 0.01 && (
        <g>
          <text
            x={640}
            y={620}
            textAnchor="middle"
            fontSize={46}
            fontFamily={SERIF}
            fontWeight={700}
            fill={C.yellow}
            opacity={seg(time, SUMMARY_START, SUMMARY_START + 0.6)}
          >
            Answer:{' '}
            {['t', 'd', 'a', 'r'].map((ch, i) => (
              <tspan
                key={ch + i}
                opacity={seg(time, SUMMARY_START + 0.5 + i * 0.45, SUMMARY_START + 1.0 + i * 0.45)}
              >
                {ch}
              </tspan>
            ))}
          </text>
          <text
            x={640}
            y={662}
            textAnchor="middle"
            fontSize={28}
            fontFamily={SERIF}
            fill={C.white}
            opacity={seg(time, SUMMARY_START + 1.6, SUMMARY_START + 2.3)}
          >
            Read k ahead. Wrap with modulo n.
          </text>
        </g>
      )}
    </Stage>
  );
}
