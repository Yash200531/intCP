'use client';

import { Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, seg } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

/**
 * Second Cyclic Shift Cipher cut, built with the teaching rules from
 * lispking/video-skills (inspected read-only, nothing installed):
 * an intro-core-summary script in short lines, one derivation step per
 * shot with at most two main objects on screen (the source string and
 * the growing output), one consistent main colour (blue) with the
 * bright yellow accent reserved for the key conclusion only, a
 * 10-15% edge safe margin on the 1280x720 stage, stepwise reveals
 * that replace the previous shot instead of stacking lines, and
 * slower pacing with think-time between steps. Fade/transform-style
 * transitions only. The skill's narration script (short spoken lines,
 * intro -> core steps -> one-line summary, 120-150 words/min) is
 * honoured by ManimPlayer speaking each shot's line with browser
 * speechSynthesis, synced to play/pause/seek with a mute toggle --
 * no saved mp3 or video file, keeping the Dec 20 client-render rule.
 * The first (manim_skill) Cyclic scene above it is untouched and
 * silent.
 */

const BLUE = C.blue;
const VALUES = ['d', 'a', 'r', 't'];
// Read order with k = 3: t, d, a, r -- source index for each shot.
const READ_ORDER = [3, 0, 1, 2];
const SHOT_STARTS = [3.2, 5.8, 8.4, 11.0];
const SUMMARY_START = 13.4;

/** Cross-fade window for one shot's headline: in, hold, out. */
function shotOpacity(time: number, start: number, end: number) {
  return fadeIn(time, start, 0.45) * (1 - seg(time, end - 0.3, end));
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

/** One source-letter box; the focused box takes the main blue. */
function TeacherBox({
  x,
  y,
  w,
  h,
  label,
  time,
  start,
  hot,
  dimmed,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  time: number;
  start: number;
  hot: boolean;
  dimmed: boolean;
}) {
  const enter = fadeIn(time, start, 0.5);
  if (enter <= 0) return null;
  return (
    <g opacity={enter * (dimmed ? 0.4 : 1)}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={16}
        fill={BLUE}
        fillOpacity={hot ? 0.2 : 0.05}
        stroke={BLUE}
        strokeWidth={hot ? 5 : 2}
      />
      <text
        x={x + w / 2}
        y={y + h / 2 + 20}
        textAnchor="middle"
        fontSize={54}
        fontFamily={SERIF}
        fontWeight={hot ? 700 : 400}
        fill={hot ? BLUE : C.white}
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
  hot,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  time: number;
  start: number;
  hot: boolean;
}) {
  const p = fadeIn(time, start, 0.5);
  if (p <= 0) return null;
  return (
    <g opacity={p} transform={`translate(0 ${20 * (1 - p)})`}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        fill={BLUE}
        fillOpacity={hot ? 0.22 : 0.08}
        stroke={BLUE}
        strokeWidth={hot ? 4 : 2}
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

/** Client-side Manim recreation for LeetCode #3210, teaching cut (16.2s). */
export function CyclicShiftCipherTeacherScene({ time }: ManimSceneProps) {
  const activeShot = SHOT_STARTS.reduce((acc, s, i) => (time >= s ? i : acc), -1);
  const activeSource = activeShot >= 0 ? READ_ORDER[activeShot] : -1;
  const summaryP = seg(time, SUMMARY_START, SUMMARY_START + 0.6);

  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Cyclic Shift Cipher</StageTitle>

      {/* Intro shot: the two starting facts, nothing else. */}
      <ShotText y={158} time={time} start={0.8} end={3.0} color={C.grey}>
        s = dart, k = 3
      </ShotText>
      <ShotText y={205} time={time} start={1.4} end={3.0} size={30}>
        Read every letter k places ahead.
      </ShotText>

      {/* Source string: inside the 10-15% safe margin (x 128..1152). */}
      {VALUES.map((value, i) => (
        <TeacherBox
          key={`${value}-${i}`}
          x={200 + i * 210}
          y={250}
          w={160}
          h={110}
          label={value}
          time={time}
          start={1.2 + i * 0.3}
          hot={activeSource === i && summaryP < 0.5}
          dimmed={activeSource >= 0 && activeSource !== i && summaryP < 0.5}
        />
      ))}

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

      {/* Arrow from the active source box down to the output row. */}
      {activeSource >= 0 && summaryP < 0.5 && (
        <g opacity={seg(time, SHOT_STARTS[activeShot], SHOT_STARTS[activeShot] + 0.4)}>
          <line
            x1={280 + activeSource * 210}
            y1={372}
            x2={400 + activeShot * 150}
            y2={452}
            stroke={BLUE}
            strokeWidth={4}
          />
          <circle cx={280 + activeSource * 210} cy={372} r={7} fill={BLUE} />
          <circle cx={400 + activeShot * 150} cy={452} r={7} fill={BLUE} />
        </g>
      )}

      {/* Output row: the second main object, built letter by letter. */}
      <text
        x={200}
        y={512}
        fontSize={28}
        fontFamily={SERIF}
        fill={C.grey}
        opacity={fadeIn(time, 2.6, 0.5)}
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
          start={SHOT_STARTS[shotIdx] + 0.3}
          hot={activeShot === shotIdx && summaryP < 0.5}
        />
      ))}

      {/* Summary shot: yellow accent only here, on the key conclusion. */}
      {summaryP > 0.01 && (
        <g opacity={summaryP}>
          <text
            x={640}
            y={620}
            textAnchor="middle"
            fontSize={46}
            fontFamily={SERIF}
            fontWeight={700}
            fill={C.yellow}
          >
            Answer: tdar
          </text>
          <text
            x={640}
            y={662}
            textAnchor="middle"
            fontSize={28}
            fontFamily={SERIF}
            fill={C.white}
          >
            Read k ahead. Wrap with modulo n.
          </text>
        </g>
      )}
    </Stage>
  );
}
