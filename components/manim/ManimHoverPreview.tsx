'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { manimAnimationMap, type ManimSceneProps } from '@/lib/manimAnimationMap';

/**
 * Scene components are created ONCE at module level (same pattern as
 * ManimPlayer). Creating dynamic() inside render would remount the
 * scene every frame. Each slug is a separate chunk, downloaded only
 * when a preview for that slug actually renders.
 */
const dynamicSceneMap: Record<string, ComponentType<ManimSceneProps>> = Object.fromEntries(
  Object.entries(manimAnimationMap).map(([slug, loader]) => [
    slug,
    dynamic(loader, {
      ssr: false,
      loading: () => <div className="h-full w-full bg-black" />,
    }),
  ]),
);

interface ManimHoverPreviewProps {
  slug: string;
  /** Cover-frame time (seconds) shown while idle. */
  posterTime: number;
  durationSeconds: number;
  /** True only while this panel is the hovered/focused/tapped one. */
  playing: boolean;
}

/**
 * A decorative, controls-free Manim preview for a saved-problems
 * collection panel: the existing client-side scene drawn live (no
 * video or image media is fetched), resting on its cover frame.
 * When `playing` turns true it plays once from the start and stops
 * on the final frame; when it turns false (pointer leaves, another
 * panel activates, the panel collapses) it stops and resets to the
 * cover frame. Only the panel whose flag is true runs a
 * requestAnimationFrame loop, so idle panels cost nothing per frame.
 * Reduced-motion visitors never auto-play: they keep the static
 * cover frame.
 */
export default function ManimHoverPreview({
  slug,
  posterTime,
  durationSeconds,
  playing,
}: ManimHoverPreviewProps) {
  const Scene = dynamicSceneMap[slug];
  const duration = Math.max(durationSeconds, posterTime);
  const coverTime = Math.min(posterTime, duration);
  // Playhead while playing. The rendered time is derived below:
  // idle panels always show coverTime, so stopping/resetting needs
  // no state write at all.
  const [playhead, setPlayhead] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const timeRef = useRef(0);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const shouldPlay = playing && !reducedMotion;

  // Restart the playhead the moment playback is requested, before
  // paint, so a re-hover never flashes the previous session's last
  // frame. (React's adjust-state-on-prop-change pattern.)
  const [prevShouldPlay, setPrevShouldPlay] = useState(shouldPlay);
  if (prevShouldPlay !== shouldPlay) {
    setPrevShouldPlay(shouldPlay);
    if (shouldPlay) setPlayhead(0);
  }

  useEffect(() => {
    if (!shouldPlay) return;
    timeRef.current = 0;
    let raf = 0;
    let last: number | null = null;
    const tick = (ts: number) => {
      if (last === null) last = ts;
      // Clamp the step so a hidden tab or a janky frame cannot make
      // the scene jump: progression stays smooth instead of spiking.
      const dt = Math.min((ts - last) / 1000, 0.1);
      last = ts;
      const next = timeRef.current + dt;
      if (next >= duration) {
        timeRef.current = duration;
        setPlayhead(duration);
        return;
      }
      timeRef.current = next;
      setPlayhead(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shouldPlay, slug, duration]);

  if (!Scene) return null;

  const time = shouldPlay ? playhead : coverTime;
  const ended = shouldPlay && playhead >= duration;

  return (
    <div
      aria-hidden="true"
      data-manim-preview={slug}
      data-manim-playing={shouldPlay && !ended ? 'true' : 'false'}
      data-manim-ended={ended ? 'true' : 'false'}
      data-manim-time={time.toFixed(2)}
      className="h-full w-full"
    >
      <Scene time={time} />
    </div>
  );
}
