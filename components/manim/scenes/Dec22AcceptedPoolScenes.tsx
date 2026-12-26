'use client';

import { AnswerLine, Caption, Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, pulse } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

const MATRIX = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
const OPERATIONS = ['--X', 'X++', 'X++'];
const TOKENS = [{ word: 'is', position: 2 }, { word: 'sentence', position: 4 }, { word: 'This', position: 1 }, { word: 'a', position: 3 }];
const SENTENCES = [
  { text: 'alice and bob love leetcode', words: 5, spaces: 4 },
  { text: 'i think so too', words: 4, spaces: 3 },
  { text: 'this is great thanks very much', words: 6, spaces: 5 },
];

/** Client-side Manim recreation for LeetCode #1572 (11.8s). */
export function CrossedDiagonalTotalScene({ time }: ManimSceneProps) {
  const rowStarts = [3.0, 4.15, 5.3];
  const completeRows = rowStarts.filter((start) => time >= start + 0.48).length;
  const total = MATRIX.slice(0, completeRows).reduce((sum, row, index) => sum + row[index] + (index === 1 ? 0 : row[2 - index]), 0);
  const gridX = 430;
  const gridY = 205;
  const cell = 102;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Crossed Diagonal Total</StageTitle>
      <AnswerLine time={time} start={8.8}>Diagonal sum = 25</AnswerLine>
      {MATRIX.flatMap((row, r) => row.map((value, c) => {
        const p = fadeIn(time, 1.0 + r * 0.12 + c * 0.08, 0.45);
        if (p <= 0) return null;
        const onDiagonal = r === c || c === 2 - r;
        const processed = onDiagonal && r < completeRows;
        const active = onDiagonal && r === completeRows && pulse(time, rowStarts[r] ?? 0, (rowStarts[r] ?? 0) + 0.8) > 0;
        return (
          <g key={`${r}-${c}`} opacity={p}>
            <rect x={gridX + c * cell} y={gridY + r * cell} width={cell - 8} height={cell - 8} rx={7} fill={processed ? 'rgba(143,227,136,0.18)' : 'rgba(255,255,255,0.06)'} stroke={processed ? C.green : active ? C.yellow : onDiagonal ? C.blue : C.grey} strokeWidth={processed || active ? 5 : 2} />
            <text x={gridX + c * cell + (cell - 8) / 2} y={gridY + r * cell + 59} textAnchor="middle" fontSize={40} fontFamily={SERIF} fill={processed ? C.green : C.white}>{value}</text>
          </g>
        );
      }))}
      <text x={870} y={280} fontSize={34} fontFamily={SERIF} fill={C.yellow} opacity={fadeIn(time, 2.2, 0.5)}>running sum: {total}</text>
      <Caption time={time} showStart={2.1} hideStart={8.8}>Take the left-to-right and right-to-left entry from each row.</Caption>
      <Caption time={time} showStart={8.8}>The shared center cell is counted only once.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #2011 (10.8s). */
export function IncrementDecrementLedgerScene({ time }: ManimSceneProps) {
  const starts = [3.0, 4.25, 5.5];
  const completed = starts.filter((start) => time >= start + 0.45).length;
  const value = [-1, 1, 1].slice(0, completed).reduce((sum, item) => sum + item, 0);
  return (
    <Stage>
      <StageTitle time={time} start={0} size={43}>Increment-Decrement Ledger</StageTitle>
      <AnswerLine time={time} start={8.6}>Final value: 1</AnswerLine>
      <text x={640} y={200} textAnchor="middle" fontSize={34} fontFamily={SERIF} fill={C.white} opacity={fadeIn(time, 1.0, 0.5)}>X starts at 0</text>
      {OPERATIONS.map((op, i) => {
        const start = starts[i];
        const p = fadeIn(time, 1.8 + i * 0.2, 0.5);
        const active = pulse(time, start, start + 0.85) > 0;
        const done = i < completed;
        return (
          <g key={op + i} opacity={p}>
            <rect x={235 + i * 285} y={300} width={220} height={112} rx={14} fill={done ? 'rgba(143,227,136,0.14)' : 'rgba(255,255,255,0.06)'} stroke={active ? C.yellow : done ? C.green : C.grey} strokeWidth={active ? 5 : 2} />
            <text x={345 + i * 285} y={370} textAnchor="middle" fontSize={48} fontFamily={SERIF} fill={op[1] === '+' ? C.green : C.red}>{op}</text>
            {done && <text x={345 + i * 285} y={455} textAnchor="middle" fontSize={30} fontFamily={SERIF} fill={C.white}>{i === 0 ? '−1' : '+1'}</text>}
          </g>
        );
      })}
      <text x={640} y={535} textAnchor="middle" fontSize={40} fontFamily={SERIF} fill={C.yellow} opacity={fadeIn(time, 2.4, 0.5)}>running X = {value}</text>
      <Caption time={time} showStart={2.4} hideStart={8.6}>The middle character tells whether to add or subtract one.</Caption>
      <Caption time={time} showStart={8.6}>Prefix and postfix forms have the same one-step effect here.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #1859 (11.7s). */
export function PositionCodeSentenceScene({ time }: ManimSceneProps) {
  const starts = [3.0, 4.0, 5.0, 6.0];
  const ordered = Array<string>(4).fill('');
  TOKENS.forEach(({ word, position }, i) => { if (time >= starts[i] + 0.45) ordered[position - 1] = word; });
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Position-Code Sentence</StageTitle>
      <AnswerLine time={time} start={9.0}>“This is a sentence”</AnswerLine>
      <text x={640} y={190} textAnchor="middle" fontSize={28} fontFamily={SERIF} fill={C.grey} opacity={fadeIn(time, 1.0, 0.4)}>shuffled words carry their destination digit</text>
      {TOKENS.map(({ word, position }, i) => {
        const p = fadeIn(time, 1.8 + i * 0.15, 0.45);
        const active = pulse(time, starts[i], starts[i] + 0.8) > 0;
        const done = time >= starts[i] + 0.45;
        const x = 175 + i * 245;
        const y = 290;
        return (
          <g key={word} opacity={p}>
            <rect x={x} y={y} width={210} height={82} rx={12} fill={done ? 'rgba(124,196,255,0.15)' : 'rgba(255,255,255,0.06)'} stroke={active ? C.yellow : done ? C.blue : C.grey} strokeWidth={active ? 5 : 2} />
            <text x={x + 105} y={y + 51} textAnchor="middle" fontSize={30} fontFamily={SERIF} fill={C.white}>{word}<tspan fill={C.yellow}>{position}</tspan></text>
          </g>
        );
      })}
      <text x={640} y={485} textAnchor="middle" fontSize={27} fontFamily={SERIF} fill={C.grey} opacity={fadeIn(time, 2.4, 0.4)}>ordered slots — digit removed</text>
      {/* All four ordered slots are drawn from the caption on (like the
          Python original) so the empty destinations are visible before
          any word lands in them; a filled word turns its slot green. */}
      {ordered.map((word, i) => {
        const slotsFade = fadeIn(time, 2.4, 0.4);
        if (slotsFade <= 0) return null;
        const wordFade = word ? fadeIn(time, starts[TOKENS.findIndex((token) => token.position === i + 1)] + 0.4, 0.4) : 0;
        return (
          <g key={i} opacity={slotsFade}>
            <rect x={285 + i * 180} y={515} width={160} height={68} rx={10} fill={word ? 'rgba(143,227,136,0.12)' : 'rgba(255,255,255,0.04)'} stroke={word ? C.green : C.grey} strokeWidth={2} strokeDasharray={word ? undefined : '8 6'} />
            {word && <text x={365 + i * 180} y={558} textAnchor="middle" fontSize={26} fontFamily={SERIF} fill={C.green} opacity={wordFade}>{word}</text>}
          </g>
        );
      })}
      <Caption time={time} showStart={2.3} hideStart={9.0}>Read the last digit, strip it off, and place the word in its slot.</Caption>
      <Caption time={time} showStart={9.0}>The position tags restore the original order directly.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #2114 (11.6s). */
export function LongestSentenceCountScene({ time }: ManimSceneProps) {
  const starts = [3.0, 4.15, 5.3];
  const complete = starts.filter((start) => time >= start + 0.45).length;
  const maximum = Math.max(0, ...SENTENCES.slice(0, complete).map((sentence) => sentence.words));
  return (
    <Stage>
      <StageTitle time={time} start={0} size={43}>Longest Sentence Count</StageTitle>
      <AnswerLine time={time} start={8.9}>Most words: 6</AnswerLine>
      {SENTENCES.map((sentence, i) => {
        const p = fadeIn(time, 1.2 + i * 0.15, 0.5);
        const active = pulse(time, starts[i], starts[i] + 0.8) > 0;
        const done = i < complete;
        return (
          <g key={sentence.text} opacity={p}>
            <rect x={145} y={190 + i * 132} width={990} height={102} rx={12} fill={done && sentence.words === maximum ? 'rgba(143,227,136,0.14)' : 'rgba(255,255,255,0.05)'} stroke={active ? C.yellow : done && sentence.words === maximum ? C.green : C.grey} strokeWidth={active ? 5 : 2} />
            <text x={185} y={248 + i * 132} fontSize={27} fontFamily={SERIF} fill={C.white}>{sentence.text}</text>
            {done && <text x={1103} y={252 + i * 132} textAnchor="end" fontSize={30} fontFamily={SERIF} fill={sentence.words === maximum ? C.green : C.blue}>{sentence.spaces} spaces + 1 = {sentence.words}</text>}
          </g>
        );
      })}
      <text x={640} y={625} textAnchor="middle" fontSize={31} fontFamily={SERIF} fill={C.yellow} opacity={fadeIn(time, 2.2, 0.5)}>best so far: {maximum || '—'}</text>
      <Caption time={time} showStart={2.1} hideStart={8.9}>With one space between words, count spaces and add one.</Caption>
      <Caption time={time} showStart={8.9}>Compare each sentence count and keep the maximum.</Caption>
    </Stage>
  );
}

/** Client-side Manim recreation for LeetCode #3545 (12.2s). */
export function KeepCommonLettersScene({ time }: ManimSceneProps) {
  const countStart = 3.1;
  const sortStart = 5.3;
  const removeStart = 7.4;
  const countsVisible = fadeIn(time, countStart, 0.45);
  const sorted = time >= sortStart;
  const removed = time >= removeStart;
  const barBase = 500;
  const barHeight = 72;
  const bars = [
    // Keep the sorted order fixed in separate lanes: crossing these bars during
    // the sort made them collide. Left-to-right order matches the cost annotation.
    { ch: 'z', count: 2, x: 420, color: removed ? C.red : C.yellow },
    { ch: 'y', count: 3, x: 690, color: removed ? C.green : C.blue },
  ];
  return (
    <Stage>
      <StageTitle time={time} start={0} size={43}>Keep the Common Letters</StageTitle>
      <AnswerLine time={time} start={10.0}>Minimum deletions = 2</AnswerLine>
      <text x={640} y={190} textAnchor="middle" fontSize={34} fontFamily={SERIF} fill={C.white} opacity={fadeIn(time, 1.0, 0.5)}>s = “yyyzz”  ·  keep at most k = 1 distinct letter</text>
      {bars.map(({ ch, count, x, color }) => {
        const p = countsVisible;
        const h = count * barHeight;
        const isRemoved = removed && ch === 'z';
        return (
          <g key={ch} opacity={p}>
            <rect x={x} y={barBase - h} width={170} height={h} rx={10} fill={isRemoved ? 'rgba(255,122,122,0.22)' : 'rgba(124,196,255,0.18)'} stroke={isRemoved ? C.red : color} strokeWidth={isRemoved ? 5 : 3} />
            <text x={x + 85} y={barBase - h / 2 + 12} textAnchor="middle" fontSize={40} fontFamily={SERIF} fill={isRemoved ? C.red : color}>{ch}: {count}</text>
            {isRemoved && <line x1={x + 35} y1={barBase - h / 2} x2={x + 135} y2={barBase - h / 2} stroke={C.red} strokeWidth={5} />}
          </g>
        );
      })}
      <text x={640} y={570} textAnchor="middle" fontSize={31} fontFamily={SERIF} fill={sorted ? C.yellow : C.grey} opacity={fadeIn(time, 4.8, 0.4)}>{sorted ? 'sorted costs: z = 2, y = 3  →  remove z' : 'count each letter as a whole group'}</text>
      <text x={640} y={622} textAnchor="middle" fontSize={30} fontFamily={SERIF} fill={C.green} opacity={fadeIn(time, removeStart, 0.5)}>keep “yyy” · delete both z characters</text>
      <Caption time={time} showStart={2.4} hideStart={10.0}>To lose one distinct letter, remove all its copies.</Caption>
      <Caption time={time} showStart={10.0}>Delete the least frequent group first to minimize the cost.</Caption>
    </Stage>
  );
}

export const DEC22_MANIM_SCENE_METADATA = {
  'crossed-diagonal-total': { duration: 11.8, cover: 7.7 },
  'increment-decrement-ledger': { duration: 10.8, cover: 7.5 },
  'position-code-sentence': { duration: 11.7, cover: 8.0 },
  'longest-sentence-count': { duration: 11.6, cover: 7.8 },
  'keep-common-letters': { duration: 12.2, cover: 8.7 },
} as const;
