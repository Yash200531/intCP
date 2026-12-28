import type { ReactNode } from 'react';
import { C, SERIF, fadeIn, seg } from './sceneUtils';

/** Black 1280x720 stage, like a Manim frame. Children draw on it. */
export function Stage({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 1280 720" className="block h-full w-full" aria-hidden="true">
      <rect x={0} y={0} width={1280} height={720} fill="#000000" />
      {children}
    </svg>
  );
}

export function StageTitle({
  children,
  time,
  start = 0,
  size = 44,
}: {
  children: ReactNode;
  time: number;
  start?: number;
  size?: number;
}) {
  const p = fadeIn(time, start, 0.8);
  if (p <= 0) return null;
  return (
    <text
      x={640}
      y={58}
      textAnchor="middle"
      fill={C.white}
      fontSize={size}
      fontWeight={700}
      fontFamily={SERIF}
      opacity={p}
    >
      {children}
    </text>
  );
}

export function AnswerLine({
  children,
  time,
  start,
  color = C.yellow,
  size = 42,
}: {
  children: ReactNode;
  time: number;
  start: number;
  color?: string;
  size?: number;
}) {
  const p = fadeIn(time, start, 1.1);
  if (p <= 0) return null;
  return (
    <text
      x={640}
      y={122}
      textAnchor="middle"
      fill={color}
      fontSize={size}
      fontWeight={700}
      fontFamily={SERIF}
      opacity={p}
      transform={`translate(0 ${12 * (1 - p)})`}
    >
      {children}
    </text>
  );
}

export function Caption({
  children,
  time,
  showStart,
  hideStart,
  color = C.white,
}: {
  children: ReactNode;
  time: number;
  showStart: number;
  hideStart?: number;
  color?: string;
}) {
  let opacity = fadeIn(time, showStart, 0.5);
  // Treat hideStart as the end of the fade-out, not its beginning. This
  // lets the next caption fade in at the same timestamp without ghosting
  // over this one on the shared caption baseline.
  if (hideStart !== undefined) opacity *= 1 - seg(time, hideStart - 0.4, hideStart);
  if (opacity <= 0.01) return null;
  return (
    <text
      x={640}
      y={678}
      textAnchor="middle"
      fill={color}
      fontSize={29}
      fontFamily={SERIF}
      opacity={opacity}
    >
      {children}
    </text>
  );
}
