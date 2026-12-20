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
};

export function hasManimScene(slug: string): boolean {
  return slug in manimAnimationMap;
}
