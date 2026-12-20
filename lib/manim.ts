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
