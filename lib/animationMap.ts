import type { ComponentType } from 'react';

export interface AnimationComponentProps {
  problemSlug: string;
  containerRef?: React.RefObject<HTMLDivElement>;
}

type AnimationEntry = ComponentType<AnimationComponentProps>;

export const animationMap: Record<string, () => Promise<{ default: AnimationEntry }>> = {
  'target-pair-match': () => import('@/components/animations/TwoSumAnimation'),
  'symmetrical-integer-check': () => import('@/components/animations/PalindromeNumberAnimation'),
  'valid-palindrome': () => import('@/components/animations/ValidPalindromeAnimation'),
  'reverse-string': () => import('@/components/animations/ReverseStringAnimation'),
  'binary-signal-streak': () => import('@/components/animations/MaxConsecutiveOnesAnimation'),
  'maximum-average-subarray-i': () => import('@/components/animations/MaxAverageSubarrayAnimation'),
  'minimal-threshold-window': () => import('@/components/animations/MinSizeSubarraySumAnimation'),
  'maximum-number-of-vowels-in-a-substring-of-given-length': () => import('@/components/animations/MaxVowelsAnimation'),
  'distinct-character-span': () => import('@/components/animations/LongestSubstringAnimation'),
  'reverse-linked-list': () => import('@/components/animations/ReverseLinkedListAnimation'),
  'linked-list-cycle': () => import('@/components/animations/LinkedListCycleAnimation'),
  'bracket-balance': () => import('@/components/animations/ValidParenthesesAnimation'),
  'stack-built-queue': () => import('@/components/animations/QueueViaStacksAnimation'),
  'kth-largest-element': () => import('@/components/animations/KthLargestHeapAnimation'),
  'minimum-tracking-stack': () => import('@/components/animations/MinStackAnimation'),
  'rotated-array-lowest-point': () => import('@/components/animations/RotatedArrayMinAnimation'),
  'nth-from-tail-node-removal': () => import('@/components/animations/NthFromTailNodeRemovalAnimation'),
  'water-held-between-bars': () => import('@/components/animations/TrappingRainWaterAnimation'),
  'ring-buffer-queue': () => import('@/components/animations/RingBufferQueueAnimation'),
  'tree-height-measure': () => import('@/components/animations/TreeHeightMeasureAnimation'),
  'linked-list-midpoint-finder': () => import('@/components/animations/LinkedListMidpointAnimation'),
  'triple-odd-run-check': () => import('@/components/animations/TripleOddRunCheckAnimation'),
  'balance-point-integer': () => import('@/components/animations/BalancePointIntegerAnimation'),
  'magazine-cut-out-note': () => import('@/components/animations/MagazineCutOutNoteAnimation'),
  'reversible-array-match': () => import('@/components/animations/ReversibleArrayMatchAnimation'),
  'palindrome-from-letters': () => import('@/components/animations/PalindromeFromLettersAnimation'),
  'root-to-leaf-sum-check': () => import('@/components/animations/RootToLeafSumCheckAnimation'),
  'subtree-pattern-hunt': () => import('@/components/animations/SubtreePatternHuntAnimation'),
  'bit-difference-count': () => import('@/components/animations/BitDifferenceCountAnimation'),
  'bucket-splash-fill': () => import('@/components/animations/BucketSplashFillAnimation'),
  'letter-rows-on-keyboard': () => import('@/components/animations/LetterRowsOnKeyboardAnimation'),
  'island-edge-measure': () => import('@/components/animations/IslandEdgeMeasureAnimation'),
  'regrouped-key-format': () => import('@/components/animations/RegroupedKeyFormatAnimation'),
  'balanced-tree-check': () => import('@/components/animations/BalancedTreeCheckAnimation'),
  'shortest-root-to-leaf-path': () => import('@/components/animations/ShortestRootToLeafAnimation'),
  'root-first-tree-walk': () => import('@/components/animations/RootFirstTreeWalkAnimation'),
  'each-word-backwards': () => import('@/components/animations/EachWordBackwardsAnimation'),
  'children-first-nary-walk': () => import('@/components/animations/ChildrenFirstNaryWalkAnimation'),
  'left-leaf-sum-tally': () => import('@/components/animations/LeftLeafSumTallyAnimation'),
  'crossed-diagonal-total': () => import('@/components/animations/DailyAcceptedPoolAnimation'),
  'increment-decrement-ledger': () => import('@/components/animations/DailyAcceptedPoolAnimation'),
  'position-code-sentence': () => import('@/components/animations/DailyAcceptedPoolAnimation'),
  'longest-sentence-count': () => import('@/components/animations/DailyAcceptedPoolAnimation'),
  'keep-common-letters': () => import('@/components/animations/DailyAcceptedPoolAnimation'),
  'bst-pair-to-target': () => import('@/components/animations/Dec23AcceptedPoolAnimation'),
  'common-words-smallest-index-sum': () => import('@/components/animations/Dec23AcceptedPoolAnimation'),
  'meeting-point-of-two-chains': () => import('@/components/animations/Dec23AcceptedPoolAnimation'),
  'all-root-to-leaf-routes': () => import('@/components/animations/Dec23AcceptedPoolAnimation'),
  'first-faulty-release': () => import('@/components/animations/Dec23AcceptedPoolAnimation'),
  'string-pair-mirrors': () => import('@/components/animations/Dec24AcceptedPoolAnimation'),
  'lift-both-ends': () => import('@/components/animations/Dec24AcceptedPoolAnimation'),
  'target-hours-tally': () => import('@/components/animations/Dec24AcceptedPoolAnimation'),
  'half-sum-symmetric-integers': () => import('@/components/animations/Dec24AcceptedPoolAnimation'),
  'set-bit-index-sum': () => import('@/components/animations/Dec24AcceptedPoolAnimation'),
  'three-sides-one-triangle': () => import('@/components/animations/Dec25AcceptedPoolAnimation'),
  'double-and-missing-number': () => import('@/components/animations/Dec25AcceptedPoolAnimation'),
  'words-holding-the-letter': () => import('@/components/animations/Dec25AcceptedPoolAnimation'),
  'keyboard-that-reverses': () => import('@/components/animations/Dec25AcceptedPoolAnimation'),
  'four-buttons-how-many-lights': () => import('@/components/animations/Dec25AcceptedPoolAnimation'),
  'divisible-versus-the-rest': () => import('@/components/animations/Dec26AcceptedPoolAnimation'),
  'keep-that-pair-sum': () => import('@/components/animations/Dec26AcceptedPoolAnimation'),
  'longest-one-way-run': () => import('@/components/animations/Dec26AcceptedPoolAnimation'),
  'most-frequent-winners': () => import('@/components/animations/Dec26AcceptedPoolAnimation'),
  'odd-tail-ones-first': () => import('@/components/animations/Dec26AcceptedPoolAnimation'),
  'alternating-lights-in-a-circle': () => import('@/components/animations/Dec27AcceptedPoolAnimation'),
  'pair-the-ends-smallest-average': () => import('@/components/animations/Dec27AcceptedPoolAnimation'),
  'one-step-to-divisible-by-three': () => import('@/components/animations/Dec27AcceptedPoolAnimation'),
  'good-pairs-across-two-arrays': () => import('@/components/animations/Dec27AcceptedPoolAnimation'),
  'bouncing-ball-in-a-queue': () => import('@/components/animations/Dec27AcceptedPoolAnimation'),
  'cyclic-shift-cipher': () => import('@/components/animations/Dec28AcceptedPoolAnimation'),
  'coin-game-last-move': () => import('@/components/animations/Dec28AcceptedPoolAnimation'),
  'tallest-triangle-you-can-build': () => import('@/components/animations/Dec28AcceptedPoolAnimation'),
  'snake-through-the-matrix': () => import('@/components/animations/Dec28AcceptedPoolAnimation'),
  'multiply-the-smallest-k-times': () => import('@/components/animations/Dec28AcceptedPoolAnimation'),
  'smallest-digits-key': () => import('@/components/animations/Dec29AcceptedPoolAnimation'),
  'date-turned-to-binary': () => import('@/components/animations/Dec29AcceptedPoolAnimation'),
  'smallest-bitwise-predecessor': () => import('@/components/animations/Dec29AcceptedPoolAnimation'),
  'even-odd-digit-balance': () => import('@/components/animations/Dec29AcceptedPoolAnimation'),
  'lights-to-cover-the-road': () => import('@/components/animations/Dec29AcceptedPoolAnimation'),
  'twin-increasing-blocks': () => import('@/components/animations/Dec30AcceptedPoolAnimation'),
  'bouncing-zero-counter': () => import('@/components/animations/Dec30AcceptedPoolAnimation'),
  'ten-down-to-one': () => import('@/components/animations/Dec30AcceptedPoolAnimation'),
  'next-all-ones-number': () => import('@/components/animations/Dec30AcceptedPoolAnimation'),
  'kth-lonely-string': () => import('@/components/animations/Dec30AcceptedPoolAnimation'),
  'distinct-layers-down-to-k': () => import('@/components/animations/Dec31AcceptedPoolAnimation'),
  'hop-around-the-circle': () => import('@/components/animations/Dec31AcceptedPoolAnimation'),
  'slowest-button-press': () => import('@/components/animations/Dec31AcceptedPoolAnimation'),
  'middle-counts-double': () => import('@/components/animations/Dec31AcceptedPoolAnimation'),
  'star-center-in-two-edges': () => import('@/components/animations/Dec31AcceptedPoolAnimation'),
  'lift-each-column-into-order': () => import('@/components/animations/Jan1AcceptedPoolAnimation'),
  'one-star-two-anchors': () => import('@/components/animations/Jan1AcceptedPoolAnimation'),
  'when-product-meets-lcm': () => import('@/components/animations/Jan1AcceptedPoolAnimation'),
  'zigzag-every-other-skipped': () => import('@/components/animations/Jan1AcceptedPoolAnimation'),
  'around-the-circle-biggest-jump': () => import('@/components/animations/Jan1AcceptedPoolAnimation'),
};

/**
 * Check if a slug has an animation component available.
 * Use this in Server Components to determine if the animation section should render.
 */
export function hasAnimationComponent(slug: string): boolean {
  return slug in animationMap;
}

export function isValidSlug(slug: string): boolean {
  return slug in animationMap;
}
