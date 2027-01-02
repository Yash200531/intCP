import type { ComponentType } from 'react';

/** Props every client-side Manim scene receives: seconds into its timeline. */
export interface ManimSceneProps {
  time: number;
}

type SceneEntry = ComponentType<ManimSceneProps>;

/**
 * slug -> lazy loader for the client-side recreation of that Manim scene.
 * Mirrors lib/animationMap.ts: each scene is its own chunk, loaded only
 * when a player for that slug actually renders, so the homepage and
 * unrelated walkthroughs never download these scenes.
 * The .py design sources stay in manim/; nothing here is rendered
 * server-side or shipped as media.
 */
export const manimAnimationMap: Record<string, () => Promise<{ default: SceneEntry }>> = {
  'water-held-between-bars': () => import('@/components/manim/scenes/WaterHeldBetweenBarsScene'),
  'binary-signal-streak': () => import('@/components/manim/scenes/BinarySignalStreakScene'),
  'linked-list-cycle': () => import('@/components/manim/scenes/LinkedListCycleScene'),
  'tree-height-measure': () => import('@/components/manim/scenes/TreeHeightMeasureScene'),
  'target-pair-match': () => import('@/components/manim/scenes/TargetPairMatchScene'),
  'bracket-balance': () => import('@/components/manim/scenes/BracketBalanceScene'),
  'crossed-diagonal-total': () => import('@/components/manim/scenes/Dec22AcceptedPoolScenes').then((m) => ({ default: m.CrossedDiagonalTotalScene })),
  'increment-decrement-ledger': () => import('@/components/manim/scenes/Dec22AcceptedPoolScenes').then((m) => ({ default: m.IncrementDecrementLedgerScene })),
  'position-code-sentence': () => import('@/components/manim/scenes/Dec22AcceptedPoolScenes').then((m) => ({ default: m.PositionCodeSentenceScene })),
  'longest-sentence-count': () => import('@/components/manim/scenes/Dec22AcceptedPoolScenes').then((m) => ({ default: m.LongestSentenceCountScene })),
  'keep-common-letters': () => import('@/components/manim/scenes/Dec22AcceptedPoolScenes').then((m) => ({ default: m.KeepCommonLettersScene })),
  'bst-pair-to-target': () => import('@/components/manim/scenes/Dec23AcceptedPoolScenes').then((m) => ({ default: m.BstPairToTargetScene })),
  'common-words-smallest-index-sum': () => import('@/components/manim/scenes/Dec23AcceptedPoolScenes').then((m) => ({ default: m.CommonWordsSmallestSumScene })),
  'meeting-point-of-two-chains': () => import('@/components/manim/scenes/Dec23AcceptedPoolScenes').then((m) => ({ default: m.MeetingPointChainsScene })),
  'all-root-to-leaf-routes': () => import('@/components/manim/scenes/Dec23AcceptedPoolScenes').then((m) => ({ default: m.AllRootToLeafRoutesScene })),
  'first-faulty-release': () => import('@/components/manim/scenes/Dec23AcceptedPoolScenes').then((m) => ({ default: m.FirstFaultyReleaseScene })),
  'string-pair-mirrors': () => import('@/components/manim/scenes/Dec24AcceptedPoolScenes').then((m) => ({ default: m.StringPairMirrorsScene })),
  'lift-both-ends': () => import('@/components/manim/scenes/Dec24AcceptedPoolScenes').then((m) => ({ default: m.LiftBothEndsScene })),
  'target-hours-tally': () => import('@/components/manim/scenes/Dec24AcceptedPoolScenes').then((m) => ({ default: m.TargetHoursTallyScene })),
  'half-sum-symmetric-integers': () => import('@/components/manim/scenes/Dec24AcceptedPoolScenes').then((m) => ({ default: m.HalfSumSymmetricIntegersScene })),
  'set-bit-index-sum': () => import('@/components/manim/scenes/Dec24AcceptedPoolScenes').then((m) => ({ default: m.SetBitIndexSumScene })),
  'three-sides-one-triangle': () => import('@/components/manim/scenes/Dec25AcceptedPoolScenes').then((m) => ({ default: m.ThreeSidesOneTriangleScene })),
  'double-and-missing-number': () => import('@/components/manim/scenes/Dec25AcceptedPoolScenes').then((m) => ({ default: m.DoubleAndMissingNumberScene })),
  'words-holding-the-letter': () => import('@/components/manim/scenes/Dec25AcceptedPoolScenes').then((m) => ({ default: m.WordsHoldingTheLetterScene })),
  'keyboard-that-reverses': () => import('@/components/manim/scenes/Dec25AcceptedPoolScenes').then((m) => ({ default: m.KeyboardThatReversesScene })),
  'four-buttons-how-many-lights': () => import('@/components/manim/scenes/Dec25AcceptedPoolScenes').then((m) => ({ default: m.FourButtonsLightsScene })),
  'divisible-versus-the-rest': () => import('@/components/manim/scenes/Dec26AcceptedPoolScenes').then((m) => ({ default: m.DivisibleVersusTheRestScene })),
  'keep-that-pair-sum': () => import('@/components/manim/scenes/Dec26AcceptedPoolScenes').then((m) => ({ default: m.KeepThatPairSumScene })),
  'longest-one-way-run': () => import('@/components/manim/scenes/Dec26AcceptedPoolScenes').then((m) => ({ default: m.LongestOneWayRunScene })),
  'most-frequent-winners': () => import('@/components/manim/scenes/Dec26AcceptedPoolScenes').then((m) => ({ default: m.MostFrequentWinnersScene })),
  'odd-tail-ones-first': () => import('@/components/manim/scenes/Dec26AcceptedPoolScenes').then((m) => ({ default: m.OddTailOnesFirstScene })),
  'alternating-lights-in-a-circle': () => import('@/components/manim/scenes/Dec27AcceptedPoolScenes').then((m) => ({ default: m.AlternatingLightsScene })),
  'pair-the-ends-smallest-average': () => import('@/components/manim/scenes/Dec27AcceptedPoolScenes').then((m) => ({ default: m.PairTheEndsScene })),
  'one-step-to-divisible-by-three': () => import('@/components/manim/scenes/Dec27AcceptedPoolScenes').then((m) => ({ default: m.OneStepDivisibleScene })),
  'good-pairs-across-two-arrays': () => import('@/components/manim/scenes/Dec27AcceptedPoolScenes').then((m) => ({ default: m.GoodPairsScene })),
  'bouncing-ball-in-a-queue': () => import('@/components/manim/scenes/Dec27AcceptedPoolScenes').then((m) => ({ default: m.BouncingBallScene })),
  'cyclic-shift-cipher': () => import('@/components/manim/scenes/CyclicShiftCipherBlendScene').then((m) => ({ default: m.CyclicShiftCipherBlendScene })),
  'cyclic-shift-cipher-blend': () => import('@/components/manim/scenes/CyclicShiftCipherBlendScene').then((m) => ({ default: m.CyclicShiftCipherBlendScene })),
  'coin-game-last-move': () => import('@/components/manim/scenes/Dec28AcceptedPoolScenes').then((m) => ({ default: m.CoinGameLastMoveScene })),
  'tallest-triangle-you-can-build': () => import('@/components/manim/scenes/Dec28AcceptedPoolScenes').then((m) => ({ default: m.TallestTriangleScene })),
  'snake-through-the-matrix': () => import('@/components/manim/scenes/Dec28AcceptedPoolScenes').then((m) => ({ default: m.SnakeThroughMatrixScene })),
  'multiply-the-smallest-k-times': () => import('@/components/manim/scenes/Dec28AcceptedPoolScenes').then((m) => ({ default: m.MultiplySmallestScene })),
  'smallest-digits-key': () => import('@/components/manim/scenes/Dec29AcceptedPoolScenes').then((m) => ({ default: m.SmallestDigitsKeyScene })),
  'date-turned-to-binary': () => import('@/components/manim/scenes/Dec29AcceptedPoolScenes').then((m) => ({ default: m.DateTurnedToBinaryScene })),
  'smallest-bitwise-predecessor': () => import('@/components/manim/scenes/Dec29AcceptedPoolScenes').then((m) => ({ default: m.SmallestBitwisePredecessorScene })),
  'even-odd-digit-balance': () => import('@/components/manim/scenes/Dec29AcceptedPoolScenes').then((m) => ({ default: m.EvenOddDigitBalanceScene })),
  'lights-to-cover-the-road': () => import('@/components/manim/scenes/Dec29AcceptedPoolScenes').then((m) => ({ default: m.LightsToCoverTheRoadScene })),
  'twin-increasing-blocks': () => import('@/components/manim/scenes/Dec30AcceptedPoolScenes').then((m) => ({ default: m.TwinIncreasingBlocksScene })),
  'bouncing-zero-counter': () => import('@/components/manim/scenes/Dec30AcceptedPoolScenes').then((m) => ({ default: m.BouncingZeroCounterScene })),
  'ten-down-to-one': () => import('@/components/manim/scenes/Dec30AcceptedPoolScenes').then((m) => ({ default: m.TenDownToOneScene })),
  'next-all-ones-number': () => import('@/components/manim/scenes/Dec30AcceptedPoolScenes').then((m) => ({ default: m.NextAllOnesNumberScene })),
  'kth-lonely-string': () => import('@/components/manim/scenes/Dec30AcceptedPoolScenes').then((m) => ({ default: m.KthLonelyStringScene })),
  'distinct-layers-down-to-k': () => import('@/components/manim/scenes/Dec31AcceptedPoolScenes').then((m) => ({ default: m.DistinctLayersDownToKScene })),
  'hop-around-the-circle': () => import('@/components/manim/scenes/Dec31AcceptedPoolScenes').then((m) => ({ default: m.HopAroundTheCircleScene })),
  'slowest-button-press': () => import('@/components/manim/scenes/Dec31AcceptedPoolScenes').then((m) => ({ default: m.SlowestButtonPressScene })),
  'middle-counts-double': () => import('@/components/manim/scenes/Dec31AcceptedPoolScenes').then((m) => ({ default: m.MiddleCountsDoubleScene })),
  'star-center-in-two-edges': () => import('@/components/manim/scenes/Dec31AcceptedPoolScenes').then((m) => ({ default: m.StarCenterInTwoEdgesScene })),
  'lift-each-column-into-order': () => import('@/components/manim/scenes/Jan1AcceptedPoolScenes').then((m) => ({ default: m.LiftEachColumnIntoOrderScene })),
  'one-star-two-anchors': () => import('@/components/manim/scenes/Jan1AcceptedPoolScenes').then((m) => ({ default: m.OneStarTwoAnchorsScene })),
  'when-product-meets-lcm': () => import('@/components/manim/scenes/Jan1AcceptedPoolScenes').then((m) => ({ default: m.WhenProductMeetsLcmScene })),
  'zigzag-every-other-skipped': () => import('@/components/manim/scenes/Jan1AcceptedPoolScenes').then((m) => ({ default: m.ZigzagEveryOtherSkippedScene })),
  'around-the-circle-biggest-jump': () => import('@/components/manim/scenes/Jan1AcceptedPoolScenes').then((m) => ({ default: m.AroundTheCircleBiggestJumpScene })),
  'each-window-looks-back': () => import('@/components/manim/scenes/Jan2AcceptedPoolScenes').then((m) => ({ default: m.EachWindowLooksBackScene })),
  'even-total-every-split-counts': () => import('@/components/manim/scenes/Jan2AcceptedPoolScenes').then((m) => ({ default: m.EvenTotalEverySplitCountsScene })),
  'adjacent-digits-honest-counts': () => import('@/components/manim/scenes/Jan2AcceptedPoolScenes').then((m) => ({ default: m.AdjacentDigitsHonestCountsScene })),
  'tallest-odd-smallest-even': () => import('@/components/manim/scenes/Jan2AcceptedPoolScenes').then((m) => ({ default: m.TallestOddSmallestEvenScene })),
  'bigger-than-distance-k-neighbours': () => import('@/components/manim/scenes/Jan2AcceptedPoolScenes').then((m) => ({ default: m.BiggerThanDistanceKScene })),
};

export function hasManimScene(slug: string): boolean {
  return slug in manimAnimationMap;
}
