import { getAllProblems, type ProblemData } from './problems';

export interface Collection {
  id: string;
  name: string;
  description: string;
  /** Tag union: a problem belongs if any of its tags is in this list. */
  tags: string[];
}

/**
 * Curated pattern collections shown on /collections.
 * Data-driven on purpose: problems are resolved from lib/problems.ts by tag,
 * so the daily-added walkthroughs join their collections automatically —
 * no per-problem registration needed here.
 */
export const COLLECTIONS: Collection[] = [
  {
    id: 'two-pointers',
    name: 'Two Pointers',
    description:
      'Converge two ends, chase a fast and a slow pointer, or meet in the middle. The pattern behind most O(N) array and linked-list scans.',
    tags: ['Two Pointers'],
  },
  {
    id: 'sliding-window',
    name: 'Sliding Window',
    description:
      'Keep a moving window over a subarray or substring and update the answer as it expands and contracts — fixed-size and variable-size alike.',
    tags: ['Sliding Window'],
  },
  {
    id: 'linked-list',
    name: 'Linked List',
    description:
      'Pointer surgery in place: reverse links, find the middle, remove from the tail, or detect a cycle without extra memory.',
    tags: ['Linked List'],
  },
  {
    id: 'hash-maps-counting',
    name: 'Hash Maps & Counting',
    description:
      'Trade space for speed: store what you have seen so each step becomes an O(1) lookup instead of a fresh scan.',
    tags: ['Hash Table', 'Counting'],
  },
  {
    id: 'stacks-queues-design',
    name: 'Stacks, Queues & Design',
    description:
      'LIFO and FIFO thinking, and building one structure out of another — plus the design problems where the data structure is the point.',
    tags: ['Stack', 'Queue', 'Design'],
  },
  {
    id: 'trees-traversal',
    name: 'Trees & Traversal',
    description:
      'Walk a tree recursively or level by level: measure its height, check root-to-leaf sums, and hunt for a subtree pattern.',
    tags: ['Tree', 'Binary Tree', 'Depth-First Search', 'Breadth-First Search'],
  },
  {
    id: 'strings',
    name: 'Strings',
    description:
      'Palindromes, brackets, windows and counts over text — filtering, scanning and matching characters the careful way.',
    tags: ['String'],
  },
  {
    id: 'binary-search-sorting',
    name: 'Binary Search & Sorting',
    description:
      'Shrink the search space by half each step, or sort first so the answer becomes a matter of positions and order.',
    tags: ['Binary Search', 'Sorting'],
  },
  {
    id: 'math-bits',
    name: 'Math & Bit Manipulation',
    description:
      'Numbers, digits and bits: prefix balances, digit tricks, and counting where two numbers differ bit by bit.',
    tags: ['Math', 'Bit Manipulation'],
  },
];

const DIFFICULTY_RANK: Record<ProblemData['difficulty'], number> = {
  Easy: 0,
  Medium: 1,
  Hard: 2,
};

/** Problems in a collection, ordered as a learning path: Easy first, then by LeetCode number. */
export function getCollectionProblems(collection: Collection): ProblemData[] {
  return getAllProblems()
    .filter((problem) => problem.tags.some((tag) => collection.tags.includes(tag)))
    .sort(
      (a, b) =>
        DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty] ||
        a.number - b.number,
    );
}

/** e.g. "5 Easy · 2 Medium" — only difficulties actually present. */
export function difficultySummary(problems: ProblemData[]): string {
  return (Object.keys(DIFFICULTY_RANK) as ProblemData['difficulty'][])
    .map((level) => {
      const count = problems.filter((p) => p.difficulty === level).length;
      return count > 0 ? `${count} ${level}` : '';
    })
    .filter(Boolean)
    .join(' · ');
}

/** Every tag used on the site with its walkthrough count, most-used first. */
export function getAllPatternsWithCounts(): { pattern: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const problem of getAllProblems()) {
    for (const tag of problem.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([pattern, count]) => ({ pattern, count })).sort(
    (a, b) => b.count - a.count || a.pattern.localeCompare(b.pattern),
  );
}

/** The collection with this URL id, if one exists. */
export function getCollectionById(id: string): Collection | undefined {
  return COLLECTIONS.find((collection) => collection.id === id);
}
