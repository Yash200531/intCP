'use client';

/*
 * Studio scene renderer: a pure function of (config, trace, time) drawn
 * on the shared black 1280x720 Stage — the same SVG primitives and
 * cover-frame/player conventions as components/manim/scenes, but the
 * numbers come from the user's edited scene code (studioLogic.ts),
 * never from eval. Box sizes and font sizes adapt to the values so
 * text always sits inside its box with padding.
 */

import { AnswerLine, Caption, Stage, StageTitle } from '../manim/Stage';
import { C, SERIF, fadeIn, lerp, pulse, seg } from '../manim/sceneUtils';
import {
  INTRO_DURATION,
  STEP_DURATION,
  type StudioConfig,
  type StudioPointer,
  type StudioTrace,
} from './studioLogic';

function valueFontSize(value: number): number {
  const len = String(value).length;
  if (len <= 1) return 48;
  if (len === 2) return 44;
  if (len === 3) return 36;
  return 28;
}

interface Props {
  config: StudioConfig;
  trace: StudioTrace;
  time: number;
}

export default function StudioScene({ config, trace, time }: Props) {
  const { steps } = trace;
  const stepStart = (i: number) => INTRO_DURATION + i * STEP_DURATION;
  const answerStart = INTRO_DURATION + steps.length * STEP_DURATION;
  const stepIdx =
    time < INTRO_DURATION
      ? -1
      : Math.min(steps.length - 1, Math.floor((time - INTRO_DURATION) / STEP_DURATION));
  const step = stepIdx >= 0 ? steps[stepIdx] : undefined;
  const answerSize = trace.answer.length > 38 ? 32 : trace.answer.length > 30 ? 36 : 42;

  const captions = (
    <>
      {stepIdx < 0 ? (
        <Caption time={time} showStart={0.9} hideStart={INTRO_DURATION + 0.4}>
          {trace.introCaption}
        </Caption>
      ) : (
        <Caption
          time={time}
          showStart={stepStart(stepIdx)}
          hideStart={stepIdx < steps.length - 1 ? stepStart(stepIdx + 1) : answerStart}
        >
          {step?.caption}
        </Caption>
      )}
      <AnswerLine time={time} start={answerStart} size={answerSize}>
        {trace.answer}
      </AnswerLine>
    </>
  );

  if (config.templateId === 'stack') {
    return (
      <Stage>
        <StageTitle time={time} start={0} size={42}>
          {config.title}
        </StageTitle>
        <StackDrawing time={time} stepIdx={stepIdx} stepStart={stepStart} stack={step?.stack ?? []} />
        {step && stepIdx >= 0 && (
          <text
            x={640}
            y={640}
            textAnchor="middle"
            fontSize={28}
            fontFamily={SERIF}
            fill={C.grey}
            opacity={seg(time, stepStart(stepIdx), stepStart(stepIdx) + 0.3)}
          >
            {step.readout}
          </text>
        )}
        {captions}
      </Stage>
    );
  }

  const nums = config.nums;
  const n = nums.length;
  const gap = 24;
  const size = Math.max(72, Math.min(112, Math.floor((1080 - (n - 1) * gap) / n)));
  const totalW = n * size + (n - 1) * gap;
  const x0 = (1280 - totalW) / 2;
  const cy = 310;
  const centerX = (i: number) => x0 + i * (size + gap) + size / 2;

  // Pointer positions lerp from the previous step during its first beat.
  const pointerPos = (pointer: StudioPointer): number => {
    if (stepIdx <= 0) return pointer.index;
    const prev = steps[stepIdx - 1]?.pointers.find((p) => p.label === pointer.label);
    if (!prev) return pointer.index;
    const p = seg(time, stepStart(stepIdx), stepStart(stepIdx) + 0.45);
    return lerp(prev.index, pointer.index, p);
  };

  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>
        {config.title}
      </StageTitle>

      {nums.map((value, i) => {
        const p = fadeIn(time, 0.7 + i * 0.15, 0.5);
        if (p <= 0) return null;
        const eliminated = step ? step.eliminated.includes(i) : false;
        const isFound = step ? step.found.includes(i) : false;
        const inWindow = step?.windowRange
          ? i >= step.windowRange[0] && i <= step.windowRange[1]
          : false;
        const isHighlight = step ? step.highlights.includes(i) : false;
        const pulseP =
          isHighlight && stepIdx >= 0
            ? pulse(time, stepStart(stepIdx), stepStart(stepIdx) + 0.65)
            : 0;
        const stroke = isFound
          ? C.green
          : inWindow
            ? C.blue
            : isHighlight
              ? C.yellow
              : eliminated
                ? '#555555'
                : C.grey;
        const fill = isFound
          ? 'rgba(143,227,136,0.16)'
          : inWindow
            ? 'rgba(124,196,255,0.14)'
            : isHighlight
              ? 'rgba(247,233,74,0.12)'
              : 'rgba(255,255,255,0.06)';
        const cx = centerX(i);
        const x = x0 + i * (size + gap);
        return (
          <g
            key={i}
            opacity={p * (eliminated ? 0.32 : 1)}
            transform={
              pulseP > 0
                ? `translate(${cx} ${cy}) scale(${1 + 0.06 * pulseP}) translate(${-cx} ${-cy})`
                : undefined
            }
          >
            <rect
              x={x}
              y={cy - size / 2}
              width={size}
              height={size}
              fill={fill}
              stroke={stroke}
              strokeWidth={isFound || inWindow || isHighlight ? 5 : 3}
            />
            <text
              x={cx}
              y={cy + valueFontSize(value) * 0.36}
              textAnchor="middle"
              fontSize={valueFontSize(value)}
              fontFamily={SERIF}
              fill={eliminated ? C.grey : isFound ? C.green : inWindow ? C.blue : C.white}
            >
              {value}
            </text>
            <text x={cx} y={cy + size / 2 + 30} textAnchor="middle" fontSize={20} fontFamily={SERIF} fill={C.grey}>
              {i}
            </text>
          </g>
        );
      })}

      {step?.windowRange && (
        <g opacity={seg(time, stepStart(stepIdx), stepStart(stepIdx) + 0.35)}>
          <line
            x1={centerX(step.windowRange[0]) - size / 2}
            x2={centerX(step.windowRange[1]) + size / 2}
            y1={cy - size / 2 - 30}
            y2={cy - size / 2 - 30}
            stroke={C.blue}
            strokeWidth={3}
          />
          <text
            x={(centerX(step.windowRange[0]) + centerX(step.windowRange[1])) / 2}
            y={cy - size / 2 - 44}
            textAnchor="middle"
            fontSize={24}
            fontFamily={SERIF}
            fill={C.blue}
          >
            window
          </text>
        </g>
      )}

      {step &&
        step.pointers.map((pointer, pi) => {
          const fx = centerX(pointerPos(pointer));
          const sameIndex = step.pointers.filter(
            (p) => Math.round(pointerPos(p)) === Math.round(pointerPos(pointer)),
          );
          const order = sameIndex.findIndex((p) => p.label === pointer.label);
          const labelOffset = sameIndex.length > 1 ? (order - (sameIndex.length - 1) / 2) * 44 : 0;
          const topY = cy - size / 2 - 36;
          return (
            <g key={`${pointer.label}-${pi}`} opacity={seg(time, stepStart(stepIdx), stepStart(stepIdx) + 0.3)}>
              <polygon
                points={`${fx},${topY + 16} ${fx - 13},${topY - 8} ${fx + 13},${topY - 8}`}
                fill={pointer.color}
              />
              <text
                x={fx + labelOffset}
                y={topY - 16}
                textAnchor="middle"
                fontSize={26}
                fontWeight={700}
                fontFamily={SERIF}
                fill={pointer.color}
              >
                {pointer.label}
              </text>
            </g>
          );
        })}

      {step && stepIdx >= 0 && (
        <text
          x={640}
          y={cy + size / 2 + 82}
          textAnchor="middle"
          fontSize={30}
          fontFamily={SERIF}
          fill={C.white}
          opacity={seg(time, stepStart(stepIdx), stepStart(stepIdx) + 0.3)}
        >
          {step.readout}
        </text>
      )}

      {captions}
    </Stage>
  );
}

function StackDrawing({
  time,
  stepIdx,
  stepStart,
  stack,
}: {
  time: number;
  stepIdx: number;
  stepStart: (i: number) => number;
  stack: number[];
}) {
  const boxW = 280;
  const boxH = 80;
  const gapY = 16;
  const bottomEdge = 580;
  const left = 640 - boxW / 2;
  const labelP = fadeIn(time, 0.6, 0.5);
  return (
    <>
      {labelP > 0 && (
        <text
          x={640}
          y={170}
          textAnchor="middle"
          fontSize={26}
          letterSpacing={6}
          fontFamily={SERIF}
          fill={C.grey}
          opacity={labelP}
        >
          STACK
        </text>
      )}
      {stack.length === 0 && (
        <g opacity={fadeIn(time, 0.7, 0.5)}>
          <rect
            x={left}
            y={bottomEdge - boxH}
            width={boxW}
            height={boxH}
            fill="rgba(255,255,255,0.04)"
            stroke="#555555"
            strokeWidth={3}
            strokeDasharray="10 8"
          />
          <text
            x={640}
            y={bottomEdge - boxH / 2 + 10}
            textAnchor="middle"
            fontSize={30}
            fontFamily={SERIF}
            fill={C.grey}
          >
            empty
          </text>
        </g>
      )}
      {stack.map((value, i) => {
        const yBottom = bottomEdge - i * (boxH + gapY);
        const y = yBottom - boxH;
        const isTop = i === stack.length - 1;
        const entryP =
          isTop && stepIdx > 0 ? seg(time, stepStart(stepIdx), stepStart(stepIdx) + 0.4) : 1;
        return (
          <g key={`${i}-${value}`} opacity={entryP}>
            <rect
              x={left}
              y={y}
              width={boxW}
              height={boxH}
              fill={isTop ? 'rgba(247,233,74,0.12)' : 'rgba(255,255,255,0.06)'}
              stroke={isTop ? C.yellow : C.grey}
              strokeWidth={isTop ? 5 : 3}
            />
            <text
              x={640}
              y={y + boxH / 2 + valueFontSize(value) * 0.36}
              textAnchor="middle"
              fontSize={valueFontSize(value)}
              fontFamily={SERIF}
              fill={isTop ? C.yellow : C.white}
            >
              {value}
            </text>
            {isTop && (
              <>
                <polygon
                  points={`${left - 18},${y + boxH / 2} ${left - 42},${y + boxH / 2 - 13} ${left - 42},${y + boxH / 2 + 13}`}
                  fill={C.yellow}
                />
                <text
                  x={left - 54}
                  y={y + boxH / 2 + 9}
                  textAnchor="end"
                  fontSize={26}
                  fontWeight={700}
                  fontFamily={SERIF}
                  fill={C.yellow}
                >
                  top
                </text>
              </>
            )}
          </g>
        );
      })}
    </>
  );
}
