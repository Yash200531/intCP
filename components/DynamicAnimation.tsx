'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { AnimationComponentProps } from '@/lib/animationMap';
import { animationMap } from '@/lib/animationMap';

/**
 * Client Component that dynamically loads an animation component based on the problem slug.
 * Uses next/dynamic with ssr: false since animations require browser APIs (GSAP, DOM).
 */
export default function DynamicAnimation({ problemSlug }: { problemSlug: string }) {
  const loader = animationMap[problemSlug];
  if (!loader) return null;

  const AnimationComponent: ComponentType<AnimationComponentProps> = dynamic(loader, {
    ssr: false,
    loading: () => (
      <div className="flex h-48 items-center justify-center text-ink-muted-48">
        Loading visualization...
      </div>
    ),
  });

  return <AnimationComponent problemSlug={problemSlug} />;
}
