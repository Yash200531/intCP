'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { ComponentType } from 'react';
import { manimAnimationMap, type ManimSceneProps } from '@/lib/manimAnimationMap';

/**
 * Scene components are created ONCE at module level (same pattern as
 * components/DynamicAnimation.tsx). Creating dynamic() inside render
 * would remount the scene every frame and lose playback state.
 * Each slug is a separate chunk, downloaded only when rendered.
 */
const dynamicSceneMap: Record<string, ComponentType<ManimSceneProps>> = Object.fromEntries(
  Object.entries(manimAnimationMap).map(([slug, loader]) => [
    slug,
    dynamic(loader, {
      ssr: false,
      loading: () => (
        <div className="flex aspect-video w-full items-center justify-center bg-black text-sm text-white/60">
          Loading animation…
        </div>
      ),
    }),
  ]),
);

function formatTime(totalSeconds: number): string {
  const seconds = Math.floor(totalSeconds);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

interface ManimPlayerProps {
  slug: string;
  title: string;
  durationSeconds: number;
}

/**
 * Plays a client-side Manim scene in the browser: no video file is
 * fetched. Playback never auto-starts (like the old preload="none"
 * videos, and friendlier to reduced-motion): the visitor presses play,
 * can pause/replay/scrub, and playback pauses itself when the player
 * scrolls off-screen or the tab is hidden. Scrubbing also lets
 * reduced-motion visitors step through frame by frame.
 */
export default function ManimPlayer({ slug, title, durationSeconds }: ManimPlayerProps) {
  const Scene = dynamicSceneMap[slug];
  const containerRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const duration = durationSeconds;

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last: number | null = null;
    const tick = (ts: number) => {
      if (last === null) last = ts;
      const dt = (ts - last) / 1000;
      last = ts;
      const next = timeRef.current + dt;
      if (next >= duration) {
        timeRef.current = duration;
        setTime(duration);
        setPlaying(false);
        return;
      }
      timeRef.current = next;
      setTime(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration]);

  // Pause when the player leaves the viewport or the tab is hidden,
  // so off-screen animations cost no CPU.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => !entry.isIntersecting)) setPlaying(false);
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    const onVisibility = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const togglePlay = useCallback(() => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (timeRef.current >= duration) {
      timeRef.current = 0;
      setTime(0);
    }
    setPlaying(true);
  }, [playing, duration]);

  const replay = useCallback(() => {
    timeRef.current = 0;
    setTime(0);
    setPlaying(true);
  }, []);

  const onScrub = useCallback((value: number) => {
    timeRef.current = value;
    setTime(value);
  }, []);

  if (!Scene) return null;

  const ended = !playing && time >= duration;

  return (
    <div ref={containerRef} className="bg-black text-white">
      <div className="aspect-video w-full" role="img" aria-label={`${title} animation`}>
        <Scene time={time} />
      </div>
      <div className="flex items-center gap-3 border-t border-white/10 px-4 py-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? `Pause ${title}` : ended ? `Replay ${title}` : `Play ${title}`}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 motion-reduce:transition-none"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={replay}
          aria-label={`Restart ${title} from the beginning`}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 motion-reduce:transition-none"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <input
          type="range"
          min={0}
          max={duration}
          step={0.05}
          value={time}
          onChange={(event) => onScrub(Number(event.target.value))}
          aria-label={`${title} timeline`}
          className="min-w-0 flex-1 accent-emerald-400"
        />
        <span className="shrink-0 font-mono text-xs text-white/70">
          {formatTime(time)} / {formatTime(duration)}
        </span>
      </div>
    </div>
  );
}
