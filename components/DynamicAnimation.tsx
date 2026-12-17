'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { AnimationComponentProps } from '@/lib/animationMap';
import { animationMap } from '@/lib/animationMap';

/**
 * Animation components are created ONCE at module level.
 * Creating dynamic() inside render (the previous pattern) produced a new
 * component type on every render, remounting the animation and losing
 * GSAP playback state. Hoisting keeps a stable identity per slug.
 */
const dynamicAnimationMap: Record<
  string,
  ComponentType<AnimationComponentProps>
> = Object.fromEntries(
  Object.entries(animationMap).map(([slug, loader]) => [
    slug,
    dynamic(loader, {
      ssr: false,
      loading: () => (
        <div className="flex h-48 items-center justify-center text-sm text-ink-muted-48">
          Loading visualization…
        </div>
      ),
    }),
  ]),
);

export default function DynamicAnimation({ problemSlug }: { problemSlug: string }) {
  const AnimationComponent = dynamicAnimationMap[problemSlug];
  if (!AnimationComponent) return null;
  return <AnimationComponent problemSlug={problemSlug} />;
}
