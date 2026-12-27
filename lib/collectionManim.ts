/**
 * Manim preview for each collection panel in Yours -> Saved problems.
 *
 * Each collection reuses one already-posted client-side Manim scene
 * (from lib/manim.ts / app/manim) that describes it. Nothing is stored
 * as video or images: the scene is drawn live in the browser, resting
 * on its cover frame and playing once on hover/focus/tap.
 *
 * posterTime is the scene's curated cover frame -- the same moments
 * ManimPlayer uses as its poster times, where title, main visual and
 * caption are all on screen. Only scenes with a curated poster time
 * are picked, so every resting thumbnail is a frame that already
 * looks good on /manim.
 */
export interface CollectionManimPreview {
  slug: string;
  posterTime: number;
}

export const COLLECTION_MANIM_PREVIEWS: Record<string, CollectionManimPreview> = {
  // Trapping rain between two closing pointers.
  'two-pointers': { slug: 'water-held-between-bars', posterTime: 7.4 },
  // A running streak/window that resets on a 0 -- the closest posted
  // scene to sliding-window tracking (no posted scene is tagged
  // Sliding Window itself).
  'sliding-window': { slug: 'binary-signal-streak', posterTime: 9.0 },
  'linked-list': { slug: 'linked-list-cycle', posterTime: 11.4 },
  'hash-maps-counting': { slug: 'target-pair-match', posterTime: 7.8 },
  'stacks-queues-design': { slug: 'bracket-balance', posterTime: 10.9 },
  'trees-traversal': { slug: 'tree-height-measure', posterTime: 9.3 },
  'strings': { slug: 'string-pair-mirrors', posterTime: 8.0 },
  'binary-search-sorting': { slug: 'first-faulty-release', posterTime: 8.0 },
  'math-bits': { slug: 'set-bit-index-sum', posterTime: 8.0 },
};
