'use client';

import { AnswerLine, Caption, Stage, StageTitle } from '../Stage';
import { C, SERIF, fadeIn, pulse } from '../sceneUtils';
import type { ManimSceneProps } from '@/lib/manimAnimationMap';

const BST_NODES = [
  { value: 5, x: 640, y: 235 },
  { value: 3, x: 380, y: 385 },
  { value: 6, x: 900, y: 385 },
  { value: 2, x: 240, y: 525 },
  { value: 4, x: 520, y: 525 },
  { value: 7, x: 1040, y: 525 },
];
const BST_EDGES: Array<[number, number]> = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]];

/** Client-side Manim recreation for LeetCode #653 (11.5s). */
export function BstPairToTargetScene({ time }: ManimSceneProps) {
  const pairFound = time >= 6.4;
  const pairActive = pulse(time, 6.4, 9.2) > 0;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>BST Pair to Target</StageTitle>
      <AnswerLine time={time} start={9.0}>3 + 6 = 9, so the answer is true</AnswerLine>
      <text x={640} y={170} textAnchor="middle" fontSize={32} fontFamily={SERIF} fill={C.white} opacity={fadeIn(time, 1.0, 0.5)}>k = 9: does a pair of different nodes add up to 9?</text>
      {BST_EDGES.map(([from, to]) => {
        const a = BST_NODES[from]; const b = BST_NODES[to];
        const p = fadeIn(time, 1.6 + to * 0.15, 0.4);
        return <line key={`${from}-${to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.grey} strokeWidth={3} opacity={p} />;
      })}
      {BST_NODES.map((node, i) => {
        const p = fadeIn(time, 1.6 + i * 0.15, 0.4);
        const isPair = node.value === 3 || node.value === 6;
        const hot = pairFound && isPair;
        return (
          <g key={node.value} opacity={p}>
            <circle cx={node.x} cy={node.y} r={47} fill={hot ? 'rgba(143,227,136,0.22)' : 'rgba(255,255,255,0.07)'} stroke={pairActive && isPair ? C.yellow : hot ? C.green : C.grey} strokeWidth={hot ? 5 : 3} />
            <text x={node.x} y={node.y + 14} textAnchor="middle" fontSize={38} fontFamily={SERIF} fill={hot ? C.green : C.white}>{node.value}</text>
          </g>
        );
      })}
      {pairFound && <text x={640} y={625} textAnchor="middle" fontSize={32} fontFamily={SERIF} fill={C.yellow} opacity={fadeIn(time, 6.4, 0.5)}>3 needs 6 — and 6 is already in the tree</text>}
      <Caption time={time} showStart={2.2} hideStart={9.0}>Remember visited values; each value checks for k minus itself.</Caption>
      <Caption time={time} showStart={9.0}>Checking before adding means a node never pairs with itself.</Caption>
    </Stage>
  );
}

const LIST_ONE = ['Shogun', 'Tapioca Express', 'Burger King', 'KFC'];
const LIST_TWO = ['KFC', 'Shogun', 'Burger King'];

function WordRow({ words, y, highlight, startX, fadeStart, time }: { words: string[]; y: number; highlight?: string; startX: number; fadeStart: number; time: number }) {
  const boxW = 268; const gap = 18;
  return (
    <g>
      {words.map((word, i) => {
        const x = startX + i * (boxW + gap);
        const p = fadeIn(time, fadeStart + i * 0.15, 0.4);
        const hot = highlight === word;
        return (
          <g key={word + i} opacity={p}>
            <rect x={x} y={y} width={boxW} height={84} rx={12} fill={hot ? 'rgba(143,227,136,0.18)' : 'rgba(255,255,255,0.06)'} stroke={hot ? C.green : C.grey} strokeWidth={hot ? 5 : 2} />
            <text x={x + boxW / 2} y={y + 53} textAnchor="middle" fontSize={29} fontFamily={SERIF} fill={hot ? C.green : C.white}>{word}</text>
          </g>
        );
      })}
    </g>
  );
}

/** Client-side Manim recreation for LeetCode #599 (11.8s). */
export function CommonWordsSmallestSumScene({ time }: ManimSceneProps) {
  const matched = time >= 6.6;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={40}>Common Words, Smallest Index Sum</StageTitle>
      <AnswerLine time={time} start={9.2}>{'["Shogun"] — smallest sum is 0 + 1'}</AnswerLine>
      <text x={72} y={238} fontSize={30} fontFamily={SERIF} fill={C.grey} opacity={fadeIn(time, 1.2, 0.4)}>list 1</text>
      <WordRow words={LIST_ONE} y={255} startX={72} fadeStart={1.4} time={time} highlight={matched ? 'Shogun' : undefined} />
      <text x={72} y={398} fontSize={30} fontFamily={SERIF} fill={C.grey} opacity={fadeIn(time, 2.2, 0.4)}>list 2</text>
      <WordRow words={LIST_TWO} y={415} startX={215} fadeStart={2.4} time={time} highlight={matched ? 'Shogun' : undefined} />
      {matched && <text x={640} y={585} textAnchor="middle" fontSize={34} fontFamily={SERIF} fill={C.yellow} opacity={fadeIn(time, 6.6, 0.5)}>Shogun: 0 + 1 = 1 — no common word beats it</text>}
      <Caption time={time} showStart={2.4} hideStart={9.2}>Index the first list once, then look up every word of the second.</Caption>
      <Caption time={time} showStart={9.2}>Keep the smallest index sum; a tie would keep both words.</Caption>
    </Stage>
  );
}

const CHAIN_A_PRIVATE = [4, 1];
const CHAIN_B_PRIVATE = [5, 6, 1];
const SHARED_TAIL = [8, 4, 5];

function ChainBox({ x, y, value, hot, faded, time, fadeStart }: { x: number; y: number; value: number; hot?: boolean; faded?: boolean; time: number; fadeStart: number }) {
  const p = fadeIn(time, fadeStart, 0.4);
  return (
    <g opacity={p * (faded ? 0.55 : 1)}>
      <rect x={x} y={y} width={142} height={86} rx={12} fill={hot ? 'rgba(143,227,136,0.20)' : 'rgba(255,255,255,0.06)'} stroke={hot ? C.green : C.grey} strokeWidth={hot ? 5 : 3} />
      <text x={x + 71} y={y + 56} textAnchor="middle" fontSize={40} fontFamily={SERIF} fill={hot ? C.green : C.white}>{value}</text>
    </g>
  );
}

/** Client-side Manim recreation for LeetCode #160 (12.0s). */
export function MeetingPointChainsScene({ time }: ManimSceneProps) {
  const merged = time >= 6.8;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>Meeting Point of Two Chains</StageTitle>
      <AnswerLine time={time} start={9.4}>First shared node: 8</AnswerLine>
      <text x={86} y={250} fontSize={32} fontFamily={SERIF} fill={C.grey} opacity={fadeIn(time, 1.2, 0.4)}>A</text>
      {CHAIN_A_PRIVATE.map((v, i) => <ChainBox key={`a${i}`} x={150 + i * 178} y={205} value={v} time={time} fadeStart={1.4 + i * 0.15} />)}
      {SHARED_TAIL.map((v, i) => <ChainBox key={`s${i}`} x={506 + i * 178} y={205} value={v} hot={merged && i === 0} time={time} fadeStart={1.8 + i * 0.15} />)}
      <text x={86} y={465} fontSize={32} fontFamily={SERIF} fill={C.grey} opacity={fadeIn(time, 2.0, 0.4)}>B</text>
      {CHAIN_B_PRIVATE.map((v, i) => <ChainBox key={`b${i}`} x={150 + i * 178} y={420} value={v} time={time} fadeStart={2.2 + i * 0.15} />)}
      {merged && <line x1={613} y1={420} x2={577} y2={291} stroke={C.green} strokeWidth={5} opacity={fadeIn(time, 6.8, 0.5)} />}
      {merged && <text x={640} y={595} textAnchor="middle" fontSize={31} fontFamily={SERIF} fill={C.yellow} opacity={fadeIn(time, 6.8, 0.5)}>after the merge, B walks the same 8, 4, 5 tail</text>}
      <Caption time={time} showStart={2.4} hideStart={9.4}>List B joins A at node 8 — values alone do not prove a shared node.</Caption>
      <Caption time={time} showStart={9.4}>Swap each pointer to the other head so both travel the same total.</Caption>
    </Stage>
  );
}

const ROUTE_NODES = [
  { value: 1, x: 640, y: 225 },
  { value: 2, x: 420, y: 365 },
  { value: 3, x: 860, y: 365 },
  { value: 5, x: 545, y: 495 },
];
const ROUTE_EDGES: Array<[number, number]> = [[0, 1], [0, 2], [1, 3]];
const ROUTE_PATHS = ['1 → 2 → 5', '1 → 3'];

/** Client-side Manim recreation for LeetCode #257 (11.8s). */
export function AllRootToLeafRoutesScene({ time }: ManimSceneProps) {
  const firstPath = time >= 5.6;
  const secondPath = time >= 7.2;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>All Root-to-Leaf Routes</StageTitle>
      <AnswerLine time={time} start={9.2}>{'["1 → 2 → 5", "1 → 3"]'}</AnswerLine>
      {ROUTE_EDGES.map(([from, to]) => {
        const a = ROUTE_NODES[from]; const b = ROUTE_NODES[to];
        return <line key={`${from}-${to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.grey} strokeWidth={3} opacity={fadeIn(time, 1.6 + to * 0.15, 0.4)} />;
      })}
      {ROUTE_NODES.map((node, i) => {
        const p = fadeIn(time, 1.6 + i * 0.15, 0.4);
        const isLeaf = node.value === 5 || node.value === 3;
        const hot = isLeaf && (node.value === 5 ? firstPath : secondPath);
        return (
          <g key={node.value} opacity={p}>
            <circle cx={node.x} cy={node.y} r={44} fill={hot ? 'rgba(143,227,136,0.20)' : 'rgba(255,255,255,0.07)'} stroke={hot ? C.green : C.grey} strokeWidth={hot ? 5 : 3} />
            <text x={node.x} y={node.y + 13} textAnchor="middle" fontSize={36} fontFamily={SERIF} fill={hot ? C.green : C.white}>{node.value}</text>
          </g>
        );
      })}
      {ROUTE_PATHS.map((path, i) => {
        const shown = i === 0 ? firstPath : secondPath;
        if (!shown) return null;
        const x = i === 0 ? 190 : 700;
        return (
          <g key={path} opacity={fadeIn(time, i === 0 ? 5.6 : 7.2, 0.45)}>
            <rect x={x} y={560} width={390} height={72} rx={12} fill="rgba(143,227,136,0.12)" stroke={C.green} strokeWidth={3} />
            <text x={x + 195} y={606} textAnchor="middle" fontSize={32} fontFamily={SERIF} fill={C.green}>{path}</text>
          </g>
        );
      })}
      <Caption time={time} showStart={2.2} hideStart={9.2}>Carry the path downward; a leaf is where a route is complete.</Caption>
      <Caption time={time} showStart={9.2}>Every leaf contributes exactly one root-to-leaf string.</Caption>
    </Stage>
  );
}

const VERSIONS = [1, 2, 3, 4, 5];

/** Client-side Manim recreation for LeetCode #278 (11.6s). */
export function FirstFaultyReleaseScene({ time }: ManimSceneProps) {
  const testedMid = time >= 3.4;
  const narrowed = time >= 5.2;
  const solved = time >= 7.4;
  return (
    <Stage>
      <StageTitle time={time} start={0} size={42}>First Faulty Release</StageTitle>
      <AnswerLine time={time} start={9.2}>First bad version: 4</AnswerLine>
      <text x={640} y={205} textAnchor="middle" fontSize={32} fontFamily={SERIF} fill={C.white} opacity={fadeIn(time, 1.2, 0.5)}>versions 1 to 5 — good, then bad from 4 onward</text>
      {VERSIONS.map((version, i) => {
        const x = 168 + i * 198;
        const isMid = version === 3;
        const activates = isMid && pulse(time, 3.4, 5.0) > 0;
        const isBad = version >= 4;
        const revealed = narrowed && isBad;
        const solvedBox = solved && version === 4;
        return (
          <g key={version} opacity={fadeIn(time, 1.6 + i * 0.12, 0.4)}>
            <rect x={x} y={300} width={158} height={104} rx={14} fill={solvedBox ? 'rgba(143,227,136,0.20)' : revealed ? 'rgba(255,122,122,0.16)' : 'rgba(255,255,255,0.06)'} stroke={activates ? C.yellow : solvedBox ? C.green : revealed ? C.red : C.grey} strokeWidth={activates || solvedBox ? 5 : 2} />
            <text x={x + 79} y={366} textAnchor="middle" fontSize={44} fontFamily={SERIF} fill={solvedBox ? C.green : revealed ? C.red : C.white}>{version}</text>
          </g>
        );
      })}
      {testedMid && <text x={640} y={470} textAnchor="middle" fontSize={31} fontFamily={SERIF} fill={C.yellow} opacity={fadeIn(time, 3.4, 0.4)}>test the middle (3): good — search only 4 to 5</text>}
      {narrowed && <text x={640} y={522} textAnchor="middle" fontSize={31} fontFamily={SERIF} fill={C.red} opacity={fadeIn(time, 5.2, 0.4)}>test 4: bad — the boundary is at or before 4</text>}
      <Caption time={time} showStart={2.2} hideStart={9.2}>Once bad, every later version is bad — one boundary to find.</Caption>
      <Caption time={time} showStart={9.2}>Each test halves the range until lo meets hi at version 4.</Caption>
    </Stage>
  );
}

export const DEC23_MANIM_SCENE_METADATA = {
  'bst-pair-to-target': { duration: 11.5, cover: 7.8 },
  'common-words-smallest-index-sum': { duration: 11.8, cover: 8.0 },
  'meeting-point-of-two-chains': { duration: 12.0, cover: 8.2 },
  'all-root-to-leaf-routes': { duration: 11.8, cover: 8.1 },
  'first-faulty-release': { duration: 11.6, cover: 8.0 },
} as const;
