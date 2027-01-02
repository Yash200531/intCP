/**
 * Manim animations shown on /manim and embedded on their matching walkthrough.
 *
 * Data-driven on purpose, like lib/collections.ts: register an animation
 * here and both the gallery and the walkthrough embed pick it up
 * automatically.
 *
 * The shipped animation is NOT a video. Each entry is recreated as a
 * client-side JS/SVG scene in components/manim/scenes/ (registered in
 * lib/manimAnimationMap.ts by slug) and drawn live in the visitor's
 * browser, so no Manim media files are stored or sent by the server.
 * The ManimCE sources in manim/ are kept in the repo as the design
 * reference the JS scenes were recreated from; they are not rendered
 * at runtime and not deployed.
 */
export interface ManimAnimation {
  /** Matches the walkthrough slug in lib/problems.ts. */
  id: string;
  title: string;
  topic: string;
  /** One line: the intuition the animation teaches. */
  description: string;
  problemSlug: string;
  /** Source scene file name inside the manim/ folder in the repo. */
  sourceFile: string;
  /** Timeline length of the client-side scene, in seconds. */
  durationSeconds: number;
}

export interface ManimTopic {
  id: string;
  name: string;
  description: string;
}

export const MANIM_TOPICS: ManimTopic[] = [
  {
    id: 'arrays-two-pointers',
    name: 'Arrays & Two Pointers',
    description:
      'Bars, water and streaks: scan an array once with the right pointer thinking and the picture gives the answer away.',
  },
  {
    id: 'linked-list',
    name: 'Linked List',
    description:
      'Pointer chasing made visible — watch a fast runner lap a slow one inside a loop.',
  },
  {
    id: 'trees',
    name: 'Trees',
    description:
      'Recursion you can see: heights grow from the leaves up until the root knows the tallest path.',
  },
  {
    id: 'hash-maps',
    name: 'Hash Maps',
    description:
      'Remember what you have seen so each new element answers in one lookup instead of a fresh scan.',
  },
  {
    id: 'stacks-strings',
    name: 'Stacks & Strings',
    description:
      'Openers go on the stack, closers must match the top — the whole matching rule in one push-pop dance.',
  },
  {
    id: 'matrix-traversal',
    name: 'Matrix Traversal',
    description: 'Use row and column indices to follow mirrored paths through a grid without counting an overlap twice.',
  },
  {
    id: 'operation-simulation',
    name: 'Operation Simulation',
    description: 'Track a small state as each instruction changes it, one clear update at a time.',
  },
  {
    id: 'string-parsing',
    name: 'String Parsing',
    description: 'Read small markers and separators to recover word order and count sentence boundaries.',
  },
  {
    id: 'frequency-greedy',
    name: 'Frequency & Greedy',
    description: 'Count whole character groups, then remove the least expensive groups needed to meet a limit.',
  },
  {
    id: 'binary-search',
    name: 'Binary Search',
    description: 'Halve the range on every test until the boundary between good and bad is the only version left.',
  },
  {
    id: 'math-digits',
    name: 'Math & Digits',
    description: 'Turn the statement into arithmetic or digit halves — watch what changes and what must stay equal.',
  },
  {
    id: 'bit-manipulation',
    name: 'Bit Manipulation',
    description: 'Read a number in binary and count its 1 bits; that count decides what enters the answer.',
  },
  {
    id: 'graphs',
    name: 'Graphs',
    description: 'Nodes and edges you can see: who is shared, who is connected, and what two edges already prove.',
  },
];

export const MANIM_ANIMATIONS: ManimAnimation[] = [
  {
    id: 'water-held-between-bars',
    title: 'Water Held Between Bars',
    topic: 'arrays-two-pointers',
    description:
      'Rain lands on every bar, but water only stays where taller bars on both sides hold it in. Fill each column to its shorter wall and add blue: 6 units.',
    problemSlug: 'water-held-between-bars',
    sourceFile: 'water_held_between_bars.py',
    durationSeconds: 10.7,
  },
  {
    id: 'binary-signal-streak',
    title: 'Binary Signal Streak',
    topic: 'arrays-two-pointers',
    description:
      'Walk the 0s and 1s once: a 1 extends the current streak, a 0 resets it, and the best streak seen never goes down. Longest run: 3.',
    problemSlug: 'binary-signal-streak',
    sourceFile: 'binary_signal_streak.py',
    durationSeconds: 11.5,
  },
  {
    id: 'linked-list-cycle',
    title: 'Linked List Cycle',
    topic: 'linked-list',
    description:
      'Send one runner forward one node at a time and another two. On a straight road the fast one vanishes ahead; in a loop it must lap the slow one — and that meeting is the proof.',
    problemSlug: 'linked-list-cycle',
    sourceFile: 'linked_list_cycle.py',
    durationSeconds: 14.1,
  },
  {
    id: 'tree-height-measure',
    title: 'Tree Height Measure',
    topic: 'trees',
    description:
      'Leaves are height 0. Every parent is 1 plus its taller child, so heights bubble up from the leaves until the root reports the longest path: 3 edges.',
    problemSlug: 'tree-height-measure',
    sourceFile: 'tree_height_measure.py',
    durationSeconds: 12.2,
  },
  {
    id: 'target-pair-match',
    title: 'Target Pair Match',
    topic: 'hash-maps',
    description:
      'For each number, ask what partner would complete the target (9 - 2 = 7). Remember every number you pass in a hash map, and the partner is found the moment it walks in.',
    problemSlug: 'target-pair-match',
    sourceFile: 'target_pair_match.py',
    durationSeconds: 10.5,
  },
  {
    id: 'bracket-balance',
    title: 'Bracket Balance',
    topic: 'stacks-strings',
    description:
      'Push every opener onto a stack; every closer must match the top or the string is invalid. Empty stack at the end means balanced.',
    problemSlug: 'bracket-balance',
    sourceFile: 'bracket_balance.py',
    durationSeconds: 13.5,
  },
  {
    id: 'crossed-diagonal-total',
    title: 'Crossed Diagonal Total',
    topic: 'matrix-traversal',
    description: 'Take both diagonal entries row by row, while counting the odd-sized center only once.',
    problemSlug: 'crossed-diagonal-total',
    sourceFile: 'crossed_diagonal_total.py',
    durationSeconds: 11.8,
  },
  {
    id: 'increment-decrement-ledger',
    title: 'Increment-Decrement Ledger',
    topic: 'operation-simulation',
    description: 'Follow the sign in each tiny instruction and watch the running value move from 0 to 1.',
    problemSlug: 'increment-decrement-ledger',
    sourceFile: 'increment_decrement_ledger.py',
    durationSeconds: 10.8,
  },
  {
    id: 'position-code-sentence',
    title: 'Position-Code Sentence',
    topic: 'string-parsing',
    description: 'Each word carries its destination; strip the position digit and place the word directly into order.',
    problemSlug: 'position-code-sentence',
    sourceFile: 'position_code_sentence.py',
    durationSeconds: 11.7,
  },
  {
    id: 'longest-sentence-count',
    title: 'Longest Sentence Count',
    topic: 'string-parsing',
    description: 'Count spaces plus one in each valid sentence, then keep the largest word total.',
    problemSlug: 'longest-sentence-count',
    sourceFile: 'longest_sentence_count.py',
    durationSeconds: 11.6,
  },
  {
    id: 'keep-common-letters',
    title: 'Keep the Common Letters',
    topic: 'frequency-greedy',
    description: 'Sort the character-group deletion costs and remove the rarest group to keep as many letters as possible.',
    problemSlug: 'keep-common-letters',
    sourceFile: 'keep_common_letters.py',
    durationSeconds: 12.2,
  },
  {
    id: 'bst-pair-to-target',
    title: 'BST Pair to Target',
    topic: 'trees',
    description: 'Visit the tree once, remembering each value. A node wins when its complement k - v is already remembered: 3 + 6 = 9.',
    problemSlug: 'bst-pair-to-target',
    sourceFile: 'bst_pair_to_target.py',
    durationSeconds: 11.5,
  },
  {
    id: 'common-words-smallest-index-sum',
    title: 'Common Words, Smallest Index Sum',
    topic: 'hash-maps',
    description: 'Index the first list, look up the second, and keep the smallest index sum: Shogun at 0 + 1 = 1.',
    problemSlug: 'common-words-smallest-index-sum',
    sourceFile: 'common_words_smallest_index_sum.py',
    durationSeconds: 11.8,
  },
  {
    id: 'meeting-point-of-two-chains',
    title: 'Meeting Point of Two Chains',
    topic: 'linked-list',
    description: 'Two chains merge at node 8. Swap each pointer to the other head and both arrive at the shared node together.',
    problemSlug: 'meeting-point-of-two-chains',
    sourceFile: 'meeting_point_of_two_chains.py',
    durationSeconds: 12.0,
  },
  {
    id: 'all-root-to-leaf-routes',
    title: 'All Root-to-Leaf Routes',
    topic: 'trees',
    description: 'Carry the path string down the tree; every leaf completes one route: 1 → 2 → 5 and 1 → 3.',
    problemSlug: 'all-root-to-leaf-routes',
    sourceFile: 'all_root_to_leaf_routes.py',
    durationSeconds: 11.8,
  },
  {
    id: 'first-faulty-release',
    title: 'First Faulty Release',
    topic: 'binary-search',
    description: 'Test the middle version, keep the half that can contain the boundary, and shrink until only version 4 remains.',
    problemSlug: 'first-faulty-release',
    sourceFile: 'first_faulty_release.py',
    durationSeconds: 11.6,
  },
  {
    id: 'string-pair-mirrors',
    title: 'String Pair Mirrors',
    topic: 'hash-maps',
    description: 'Remember each word until its mirror arrives: cd waits for dc, ac waits for ca, and zz is left over.',
    problemSlug: 'string-pair-mirrors',
    sourceFile: 'string_pair_mirrors.py',
    durationSeconds: 11.8,
  },
  {
    id: 'lift-both-ends',
    title: 'Lift Both Ends',
    topic: 'math-digits',
    description: 'Send x down and num up on every operation. They meet after closing the gap by 2t: 4 + 2 = 6.',
    problemSlug: 'lift-both-ends',
    sourceFile: 'lift_both_ends.py',
    durationSeconds: 11.6,
  },
  {
    id: 'target-hours-tally',
    title: 'Target Hours Tally',
    topic: 'arrays-two-pointers',
    description: 'Scan the hours once and tally every value that reaches 2: the count climbs to 3.',
    problemSlug: 'target-hours-tally',
    sourceFile: 'target_hours_tally.py',
    durationSeconds: 11.5,
  },
  {
    id: 'half-sum-symmetric-integers',
    title: 'Half-Sum Symmetric Integers',
    topic: 'math-digits',
    description: 'Split each four-digit number into halves and compare sums: 1203 gives 1+2 and 0+3, both 3.',
    problemSlug: 'half-sum-symmetric-integers',
    sourceFile: 'half_sum_symmetric_integers.py',
    durationSeconds: 12.0,
  },
  {
    id: 'set-bit-index-sum',
    title: 'Set-Bit Index Sum',
    topic: 'bit-manipulation',
    description: 'Read each index in binary and keep only one-bit indices: 1, 10 and 100 contribute 10 + 1 + 2.',
    problemSlug: 'set-bit-index-sum',
    sourceFile: 'set_bit_index_sum.py',
    durationSeconds: 11.8,
  },
  {
    id: 'three-sides-one-triangle',
    title: 'Three Sides, One Triangle',
    topic: 'math-digits',
    description: 'Check every pair sum first: 3+4, 3+5 and 4+5 all beat the third side, and no sides match.',
    problemSlug: 'three-sides-one-triangle',
    sourceFile: 'three_sides_one_triangle.py',
    durationSeconds: 11.6,
  },
  {
    id: 'double-and-missing-number',
    title: 'Double and Missing Number',
    topic: 'matrix-traversal',
    description: 'Mark each grid value once: the second 2 repeats, and 4 is never marked.',
    problemSlug: 'double-and-missing-number',
    sourceFile: 'double_and_missing_number.py',
    durationSeconds: 11.8,
  },
  {
    id: 'words-holding-the-letter',
    title: 'Words Holding the Letter',
    topic: 'string-parsing',
    description: 'Search each word for a: abc and aaaa hit, so indices 0 and 2 are kept.',
    problemSlug: 'words-holding-the-letter',
    sourceFile: 'words_holding_the_letter.py',
    durationSeconds: 11.5,
  },
  {
    id: 'keyboard-that-reverses',
    title: 'Keyboard That Reverses',
    topic: 'operation-simulation',
    description: 'Type s t r, press i and the screen flips to rts, then n and g append.',
    problemSlug: 'keyboard-that-reverses',
    sourceFile: 'keyboard_that_reverses.py',
    durationSeconds: 12.0,
  },
  {
    id: 'four-buttons-how-many-lights',
    title: 'Four Buttons, How Many Lights?',
    topic: 'bit-manipulation',
    description: 'One press on each of four buttons gives four different on/off patterns for n = 3.',
    problemSlug: 'four-buttons-how-many-lights',
    sourceFile: 'four_buttons_how_many_lights.py',
    durationSeconds: 11.8,
  },
  {
    id: 'divisible-versus-the-rest',
    title: 'Divisible Versus the Rest',
    topic: 'math-digits',
    description: 'Two triangular sums: total 55, multiples 3+6+9 = 18, and the rest 37 minus 18.',
    problemSlug: 'divisible-versus-the-rest',
    sourceFile: 'divisible_versus_the_rest.py',
    durationSeconds: 11.6,
  },
  {
    id: 'keep-that-pair-sum',
    title: 'Keep That Pair Sum',
    topic: 'operation-simulation',
    description: 'Delete the front pair for a score of 5, then the next front pair 1+4 matches it too.',
    problemSlug: 'keep-that-pair-sum',
    sourceFile: 'keep_that_pair_sum.py',
    durationSeconds: 11.8,
  },
  {
    id: 'longest-one-way-run',
    title: 'Longest One-Way Run',
    topic: 'arrays-two-pointers',
    description: 'Up run hits 2, down run hits 2, then 3 to 3 resets both: the best one-way run is 2.',
    problemSlug: 'longest-one-way-run',
    sourceFile: 'longest_one_way_run.py',
    durationSeconds: 11.7,
  },
  {
    id: 'most-frequent-winners',
    title: 'Most-Frequent Winners',
    topic: 'frequency-greedy',
    description: 'Frequencies peak at 2 for both 1 and 2, so the winning occurrences add to 2 + 2.',
    problemSlug: 'most-frequent-winners',
    sourceFile: 'most_frequent_winners.py',
    durationSeconds: 11.8,
  },
  {
    id: 'odd-tail-ones-first',
    title: 'Odd Tail, Ones First',
    topic: 'frequency-greedy',
    description: 'Two 1s and two 0s: one spare 1 up front, both zeros, and the saved 1 last for oddness.',
    problemSlug: 'odd-tail-ones-first',
    sourceFile: 'odd_tail_ones_first.py',
    durationSeconds: 11.6,
  },
  {
    id: 'alternating-lights-in-a-circle',
    title: 'Alternating Lights in a Circle',
    topic: 'arrays-two-pointers',
    description: 'Check three tiles around the circle: 0-1-0 alternates, the wrap-around triples at the end count too.',
    problemSlug: 'alternating-lights-in-a-circle',
    sourceFile: 'alternating_lights_in_a_circle.py',
    durationSeconds: 11.6,
  },
  {
    id: 'pair-the-ends-smallest-average',
    title: 'Pair the Ends, Keep the Smallest Average',
    topic: 'arrays-two-pointers',
    description: 'Sort once, pair the ends inward: averages 8, 8, 6 and 5.5, and the smallest is the answer.',
    problemSlug: 'pair-the-ends-smallest-average',
    sourceFile: 'pair_the_ends_smallest_average.py',
    durationSeconds: 11.8,
  },
  {
    id: 'one-step-to-divisible-by-three',
    title: 'One Step to Divisible by Three',
    topic: 'math-digits',
    description: 'Remainder 1 steps down, remainder 2 steps up: 1, 2 and 4 each cost one operation.',
    problemSlug: 'one-step-to-divisible-by-three',
    sourceFile: 'one_step_to_divisible_by_three.py',
    durationSeconds: 11.5,
  },
  {
    id: 'good-pairs-across-two-arrays',
    title: 'Good Pairs Across Two Arrays',
    topic: 'operation-simulation',
    description: 'Test every pair against nums2 times k: five good pairs in [1,3,4] by [1,3,4] with k = 1.',
    problemSlug: 'good-pairs-across-two-arrays',
    sourceFile: 'good_pairs_across_two_arrays.py',
    durationSeconds: 11.8,
  },
  {
    id: 'bouncing-ball-in-a-queue',
    title: 'Bouncing Ball in a Queue',
    topic: 'operation-simulation',
    description: 'The ball bounces 0-1-2-1-0: after the round-trip period, step 5 of 3 children lands on child 1.',
    problemSlug: 'bouncing-ball-in-a-queue',
    sourceFile: 'bouncing_ball_in_a_queue.py',
    durationSeconds: 11.7,
  },
  {
    id: 'cyclic-shift-cipher',
    title: 'Cyclic Shift Cipher',
    topic: 'stacks-strings',
    description: 'Read k ahead from the original: dart with k = 3 wraps t-d-a-r, built letter by letter.',
    problemSlug: 'cyclic-shift-cipher',
    sourceFile: 'cyclic_shift_cipher.py',
    durationSeconds: 18,
  },
  {
    id: 'coin-game-last-move',
    title: 'Coin Game: Who Makes the Last Move?',
    topic: 'math-digits',
    description: '115 has one breakdown, 1x75 + 4x10: turns = min(2, 7/4) = 1, odd, so Alice goes last.',
    problemSlug: 'coin-game-last-move',
    sourceFile: 'coin_game_last_move.py',
    durationSeconds: 11.8,
  },
  {
    id: 'tallest-triangle-you-can-build',
    title: 'Tallest Triangle You Can Build',
    topic: 'math-digits',
    description: 'Start red stalls at row 3; start blue spends 1B + 2R + 3B and reaches height 3.',
    problemSlug: 'tallest-triangle-you-can-build',
    sourceFile: 'tallest_triangle_you_can_build.py',
    durationSeconds: 11.7,
  },
  {
    id: 'snake-through-the-matrix',
    title: 'Snake Through the Matrix',
    topic: 'matrix-traversal',
    description: 'RIGHT then DOWN from (0,0) to (1,1) in a 2x2 grid: value 1 x 2 + 1 = 3.',
    problemSlug: 'snake-through-the-matrix',
    sourceFile: 'snake_through_the_matrix.py',
    durationSeconds: 11.8,
  },
  {
    id: 'multiply-the-smallest-k-times',
    title: 'Multiply the Smallest, K Times',
    topic: 'operation-simulation',
    description: 'Five rounds on the first minimum: 1, then 2, 2, 3 and the first 4 double in turn.',
    problemSlug: 'multiply-the-smallest-k-times',
    sourceFile: 'multiply_the_smallest_k_times.py',
    durationSeconds: 11.6,
  },
  {
    id: 'smallest-digits-key',
    title: 'Smallest Digits Make the Key',
    topic: 'math-digits',
    description: 'Pad to four digits, then take the column minimum: 0001, 0010, 1000 makes every column 0.',
    problemSlug: 'smallest-digits-key',
    sourceFile: 'smallest_digits_key.py',
    durationSeconds: 11.8,
  },
  {
    id: 'date-turned-to-binary',
    title: 'Date Turned to Binary',
    topic: 'string-parsing',
    description: 'Slice 2080-02-29 at the fixed dashes and convert each piece: 2080, 2 and 29 in binary.',
    problemSlug: 'date-turned-to-binary',
    sourceFile: 'date_turned_to_binary.py',
    durationSeconds: 11.8,
  },
  {
    id: 'smallest-bitwise-predecessor',
    title: 'Smallest Bitwise Predecessor',
    topic: 'bit-manipulation',
    description: 'Scan x upward for 7: 0|1, 1|2 and 2|3 miss, and 3|4 = 7 is the first hit.',
    problemSlug: 'smallest-bitwise-predecessor',
    sourceFile: 'smallest_bitwise_predecessor.py',
    durationSeconds: 11.8,
  },
  {
    id: 'even-odd-digit-balance',
    title: 'Even-Odd Digit Balance',
    topic: 'math-digits',
    description: 'Route each digit by index parity in 24123: evens 2+1+3 and odds 4+2 both reach 6.',
    problemSlug: 'even-odd-digit-balance',
    sourceFile: 'even_odd_digit_balance.py',
    durationSeconds: 11.8,
  },
  {
    id: 'lights-to-cover-the-road',
    title: 'Lights to Cover the Road',
    topic: 'arrays-two-pointers',
    description: 'The bulb at 3 lights 1 to 4; the first dark spot 0 gets a bulb at 1 and the road is done.',
    problemSlug: 'lights-to-cover-the-road',
    sourceFile: 'lights_to_cover_the_road.py',
    durationSeconds: 11.8,
  },
  {
    id: 'twin-increasing-blocks',
    title: 'Twin Increasing Blocks',
    topic: 'arrays-two-pointers',
    description: 'Run 2,5,7,8,9 then 2,3,4: previous run 5, current run 3, and k = 3 is met across the boundary.',
    problemSlug: 'twin-increasing-blocks',
    sourceFile: 'twin_increasing_blocks.py',
    durationSeconds: 11.8,
  },
  {
    id: 'bouncing-zero-counter',
    title: 'The Bouncing Zero Counter',
    topic: 'operation-simulation',
    description: 'Total 6: at index 1 left 1 vs right 5 fails, at index 3 left 3 vs right 3 pays both directions.',
    problemSlug: 'bouncing-zero-counter',
    sourceFile: 'bouncing_zero_counter.py',
    durationSeconds: 11.8,
  },
  {
    id: 'ten-down-to-one',
    title: 'Ten Down to One',
    topic: 'operation-simulation',
    description: 'Alice takes 10 from 12, Bob needs 9 with only 2 left — the countdown decides who is stuck.',
    problemSlug: 'ten-down-to-one',
    sourceFile: 'ten_down_to_one.py',
    durationSeconds: 11.8,
  },
  {
    id: 'next-all-ones-number',
    title: 'Next All-Ones Number',
    topic: 'bit-manipulation',
    description: 'Climb 1, 3, 7, 15: 15 is 1111 in binary and the first all-ones number reaching n = 10.',
    problemSlug: 'next-all-ones-number',
    sourceFile: 'next_all_ones_number.py',
    durationSeconds: 11.8,
  },
  {
    id: 'kth-lonely-string',
    title: 'The Kth Lonely String',
    topic: 'hash-maps',
    description: 'Counts d=1, b=2, c=2, a=1: scanning in order, d is first distinct and a is the second.',
    problemSlug: 'kth-lonely-string',
    sourceFile: 'kth_lonely_string.py',
    durationSeconds: 11.8,
  },
  {
    id: 'distinct-layers-down-to-k',
    title: 'Distinct Layers Down to K',
    topic: 'frequency-greedy',
    description: 'Distinct above k are 5 and 4: peel 5 to 4, then everything to 2 — two operations.',
    problemSlug: 'distinct-layers-down-to-k',
    sourceFile: 'distinct_layers_down_to_k.py',
    durationSeconds: 11.8,
  },
  {
    id: 'hop-around-the-circle',
    title: 'Hop Around the Circle',
    topic: 'operation-simulation',
    description: 'Hop 3 right, 2 left wrapping, 1 right, 1 right wrapping: the circle gives [1,1,1,3].',
    problemSlug: 'hop-around-the-circle',
    sourceFile: 'hop_around_the_circle.py',
    durationSeconds: 11.8,
  },
  {
    id: 'slowest-button-press',
    title: 'Slowest Button Press',
    topic: 'arrays-two-pointers',
    description: 'Gaps 2, 3, 4, 6: button 1 again at 15-9 = 6 is the press that took longest.',
    problemSlug: 'slowest-button-press',
    sourceFile: 'slowest_button_press.py',
    durationSeconds: 11.8,
  },
  {
    id: 'middle-counts-double',
    title: 'The Middle Counts Double',
    topic: 'arrays-two-pointers',
    description: 'Windows [1,2,1] and [2,1,4] fail doubled; [1,4,1] doubles its ends to exactly 4.',
    problemSlug: 'middle-counts-double',
    sourceFile: 'middle_counts_double.py',
    durationSeconds: 11.8,
  },
  {
    id: 'star-center-in-two-edges',
    title: 'Star Center in Two Edges',
    topic: 'graphs',
    description: 'Edges [1,2] and [2,3] share only node 2: the shared node of two edges is the center.',
    problemSlug: 'star-center-in-two-edges',
    sourceFile: 'star_center_in_two_edges.py',
    durationSeconds: 11.8,
  },
  {
    id: 'lift-each-column-into-order',
    title: 'Lift Each Column Into Order',
    topic: 'matrix-traversal',
    description: 'Column 0 climbs 3, 4, 5, 6 (cost 11); column 1 needs one lift of 4 — 15 operations in all.',
    problemSlug: 'lift-each-column-into-order',
    sourceFile: 'lift_each_column_into_order.py',
    durationSeconds: 11.8,
  },
  {
    id: 'one-star-two-anchors',
    title: 'One Star, Two Anchors',
    topic: 'string-parsing',
    description: '"ee" at index 1, then "e" after it at index 7: the star covers "tcod" and "eetcode" matches.',
    problemSlug: 'one-star-two-anchors',
    sourceFile: 'one_star_two_anchors.py',
    durationSeconds: 11.8,
  },
  {
    id: 'when-product-meets-lcm',
    title: 'When Product Meets LCM',
    topic: 'math-digits',
    description: '[1,2,1,1,1] has prod 2, gcd 1, lcm 2 — and 2 == 2 × 1 at length 5.',
    problemSlug: 'when-product-meets-lcm',
    sourceFile: 'when_product_meets_lcm.py',
    durationSeconds: 11.8,
  },
  {
    id: 'zigzag-every-other-skipped',
    title: 'Zigzag, Every Other Skipped',
    topic: 'matrix-traversal',
    description: 'Visit order 1,2,3,6,5,4,7,8,9 and keep every other: [1,3,5,7,9] — the toggle never resets.',
    problemSlug: 'zigzag-every-other-skipped',
    sourceFile: 'zigzag_every_other_skipped.py',
    durationSeconds: 11.8,
  },
  {
    id: 'around-the-circle-biggest-jump',
    title: 'Around the Circle, Biggest Jump',
    topic: 'arrays-two-pointers',
    description: 'Jumps 1, 2, then the wrap pair |4 − 1| = 3 — the biggest jump crosses the seam.',
    problemSlug: 'around-the-circle-biggest-jump',
    sourceFile: 'around_the_circle_biggest_jump.py',
    durationSeconds: 11.8,
  },
  {
    id: 'each-window-looks-back',
    title: 'Each Window Looks Back',
    topic: 'arrays-two-pointers',
    description: 'Windows [2], [2,3], [3,1] sum to 2+5+4 — prefix sums make each look-back one subtraction.',
    problemSlug: 'each-window-looks-back',
    sourceFile: 'each_window_looks_back.py',
    durationSeconds: 11.8,
  },
  {
    id: 'even-total-every-split-counts',
    title: 'Even Total, Every Split Counts',
    topic: 'arrays-two-pointers',
    description: 'Total 36 is even, so diff = 2L - total is even at all 4 splits — parity decides everything.',
    problemSlug: 'even-total-every-split-counts',
    sourceFile: 'even_total_every_split_counts.py',
    durationSeconds: 11.8,
  },
  {
    id: 'adjacent-digits-honest-counts',
    title: 'Adjacent Digits, Honest Counts',
    topic: 'string-parsing',
    description: '"2523533": 5 is dishonest, but "23" pairs two honest digits — first valid pair wins.',
    problemSlug: 'adjacent-digits-honest-counts',
    sourceFile: 'adjacent_digits_honest_counts.py',
    durationSeconds: 11.8,
  },
  {
    id: 'tallest-odd-smallest-even',
    title: 'Tallest Odd, Smallest Even',
    topic: 'frequency-greedy',
    description: 'a=5 odd, b=2 even, c=1 odd: max odd 5 minus min even 2 gives 3.',
    problemSlug: 'tallest-odd-smallest-even',
    sourceFile: 'tallest_odd_smallest_even.py',
    durationSeconds: 11.8,
  },
  {
    id: 'bigger-than-distance-k-neighbours',
    title: 'Bigger Than Distance-k Neighbours',
    topic: 'arrays-two-pointers',
    description: '[1,3,2,1,5,4] with k=2: 3, 5 and 4 beat their distance-2 neighbours — sum 12.',
    problemSlug: 'bigger-than-distance-k-neighbours',
    sourceFile: 'bigger_than_distance_k.py',
    durationSeconds: 11.8,
  },
];

/** The Manim animation embedded on a walkthrough page, if that problem has one. */
export function getManimByProblemSlug(slug: string): ManimAnimation | undefined {
  return MANIM_ANIMATIONS.find((animation) => animation.problemSlug === slug);
}

export function getManimByTopic(topicId: string): ManimAnimation[] {
  return MANIM_ANIMATIONS.filter((animation) => animation.topic === topicId);
}

/** e.g. 42 -> "0:42"; hides the value when it is not known yet. */
export function formatManimDuration(totalSeconds: number): string | null {
  if (!totalSeconds || totalSeconds < 1) return null;
  const seconds = Math.round(totalSeconds);
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}
