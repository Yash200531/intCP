'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize, Minimize, Pause, Play, RotateCcw } from 'lucide-react';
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
  // Round the total: the card meta uses lib/manim.ts
  // formatManimDuration (Math.round), so flooring here showed the
  // Position-Code card as 0:11 in the player while its meta said 0:12.
  const seconds = Math.round(totalSeconds);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Elapsed time floors like a normal player, except the finished
 * state shows the rounded total so the two sides always agree. */
function formatElapsed(current: number, duration: number): string {
  if (current >= duration - 0.05) return formatTime(duration);
  const seconds = Math.floor(current);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * Cover-frame time (seconds) shown before the first play, per slug.
 * Each value is the moment where the title, the main visual and the
 * caption are all on screen but the final answer line has not appeared
 * yet (checked against the old saved posters in git history only as a
 * frame reference). The cover is the scene itself drawn live at that
 * time in the browser — no poster/image/video files are stored or
 * sent. Pressing play (or scrubbing) switches to the real timeline,
 * which starts at 0.
 */
const POSTER_TIMES: Record<string, number> = {
  'water-held-between-bars': 7.4,
  'binary-signal-streak': 9.0,
  'linked-list-cycle': 11.4,
  'tree-height-measure': 9.3,
  'target-pair-match': 7.8,
  'bracket-balance': 10.9,
  'crossed-diagonal-total': 7.7,
  'increment-decrement-ledger': 7.5,
  'position-code-sentence': 8.0,
  'longest-sentence-count': 7.8,
  'keep-common-letters': 8.7,
  'bst-pair-to-target': 7.8,
  'common-words-smallest-index-sum': 8.0,
  'meeting-point-of-two-chains': 8.2,
  'all-root-to-leaf-routes': 8.1,
  'first-faulty-release': 8.0,
  'string-pair-mirrors': 8.0,
  'lift-both-ends': 8.0,
  'target-hours-tally': 8.0,
  'half-sum-symmetric-integers': 8.0,
  'set-bit-index-sum': 8.0,
  'three-sides-one-triangle': 8.0,
  'double-and-missing-number': 8.0,
  'words-holding-the-letter': 8.0,
  'keyboard-that-reverses': 8.0,
  'four-buttons-how-many-lights': 8.0,
  'cyclic-shift-cipher': 13.2,
  'cyclic-shift-cipher-blend': 13.2,
  'smallest-digits-key': 8.0,
  'date-turned-to-binary': 8.0,
  'smallest-bitwise-predecessor': 8.0,
  'even-odd-digit-balance': 8.0,
  'lights-to-cover-the-road': 8.0,
  'twin-increasing-blocks': 8.0,
  'bouncing-zero-counter': 8.0,
  'ten-down-to-one': 8.0,
  'next-all-ones-number': 8.0,
  'kth-lonely-string': 8.0,
  'distinct-layers-down-to-k': 8.0,
  'hop-around-the-circle': 8.0,
  'slowest-button-press': 8.0,
  'middle-counts-double': 8.0,
  'star-center-in-two-edges': 8.0,
  'lift-each-column-into-order': 8.0,
  'one-star-two-anchors': 8.0,
  'when-product-meets-lcm': 8.0,
  'zigzag-every-other-skipped': 8.0,
  'around-the-circle-biggest-jump': 8.0,
  'each-window-looks-back': 8.0,
  'even-total-every-split-counts': 8.0,
  'adjacent-digits-honest-counts': 8.0,
  'tallest-odd-smallest-even': 8.0,
  'bigger-than-distance-k-neighbours': 8.0,
};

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
  // False until the visitor presses play/scrubs: until then the stage
  // shows the live cover frame (posterTime) instead of a black t=0.
  const [started, setStarted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(false);
  const duration = durationSeconds;
  const posterTime = Math.min(POSTER_TIMES[slug] ?? 1.2, duration);
  const sceneTime = started ? time : posterTime;
  // Blended playback pacing: most scenes run a touch slower so each
  // step has think-time before the next (lispking pacing), without
  // changing any scene's internal timings. The blended Cyclic cut was
  // already authored at this slower pace, so it plays at authored speed.
  const playbackRate =
    slug === 'cyclic-shift-cipher' || slug === 'cyclic-shift-cipher-blend' ? 1 : 0.89;

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last: number | null = null;
    const tick = (ts: number) => {
      if (last === null) last = ts;
      const dt = (ts - last) / 1000;
      last = ts;
      const next = timeRef.current + dt * playbackRate;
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
  }, [playing, duration, playbackRate]);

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

  // Fullscreen is offered only where the browser supports element
  // fullscreen (e.g. hidden on iPhone Safari, which lacks it).
  // We fullscreen the whole player container — stage plus controls —
  // and track fullscreenchange so the icon flips, including when the
  // visitor exits with Esc (handled natively by the browser).
  useEffect(() => {
    const check = () => {
      const el = containerRef.current;
      if (!el) return;
      setFullscreenSupported(
        document.fullscreenEnabled && typeof el.requestFullscreen === 'function',
      );
      setIsFullscreen(document.fullscreenElement === el);
    };
    check();
    document.addEventListener('fullscreenchange', check);
    return () => document.removeEventListener('fullscreenchange', check);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
      } else {
        const result = el.requestFullscreen();
        if (result && typeof result.catch === 'function') {
          void result.catch(() => undefined);
        }
      }
    } catch {
      // Unsupported or rejected by the browser: stay in normal view.
    }
  }, []);

  const togglePlay = useCallback(() => {
    if (playing) {
      setPlaying(false);
      return;
    }
    // First play leaves the cover frame and starts from the beginning
    // (timeRef is still 0, so the timeline runs normally from t=0).
    setStarted(true);
    if (timeRef.current >= duration) {
      timeRef.current = 0;
      setTime(0);
    }
    setPlaying(true);
  }, [playing, duration]);

  const replay = useCallback(() => {
    setStarted(true);
    timeRef.current = 0;
    setTime(0);
    setPlaying(true);
  }, []);

  const onScrub = useCallback((value: number) => {
    setStarted(true);
    timeRef.current = value;
    setTime(value);
  }, []);

  if (!Scene) return null;

  const ended = started && !playing && time >= duration;

  const currentTime = started ? time : 0;
  const progress = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const playLabel = playing ? `Pause ${title}` : ended ? `Replay ${title}` : `Play ${title}`;

  return (
    <div
      ref={containerRef}
      className={`manim-player relative isolate flex flex-col overflow-hidden bg-black text-white ${isFullscreen ? 'h-full' : ''}`}
    >
      {/* The stage keeps its exact 1280x720 geometry and the controls
          sit in a reserved strip directly below it (same row, same
          order), so neither the centre icon nor the scrubber/time row
          ever crosses scene boxes, lines or the caption baseline. */}
      <div
        className={`manim-player-stage relative w-full ${isFullscreen ? 'min-h-0 flex-1' : 'aspect-video'}`}
        role="img"
        aria-label={`${title} animation`}
      >
        <div className="absolute inset-0">
          <Scene time={sceneTime} />
        </div>
        {!playing && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playLabel}
            className="group absolute inset-0 z-20 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
          >
            {ended ? (
              <RotateCcw className="h-7 w-7 text-white drop-shadow-[0_1px_5px_rgba(0,0,0,0.7)] transition-transform group-hover:scale-110 group-active:scale-95 motion-reduce:transition-none sm:h-8 sm:w-8" />
            ) : (
              <Play className="ml-0.5 h-7 w-7 fill-current text-white drop-shadow-[0_1px_5px_rgba(0,0,0,0.7)] transition-transform group-hover:scale-110 group-active:scale-95 motion-reduce:transition-none sm:h-8 sm:w-8" />
            )}
          </button>
        )}
      </div>
      <div className="manim-player-controls relative z-30 shrink-0 border-t border-white/10 bg-black px-3 pb-2.5 pt-2 sm:px-4">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playLabel}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95 motion-reduce:transition-none"
          >
            {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
          </button>
          <button
            type="button"
            onClick={replay}
            aria-label={`Restart ${title} from the beginning`}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95 motion-reduce:transition-none min-[420px]:inline-flex"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={0}
            max={duration}
            step={0.05}
            value={currentTime}
            onChange={(event) => onScrub(Number(event.target.value))}
            aria-label={`${title} timeline`}
            aria-valuetext={`${formatElapsed(currentTime, duration)} of ${formatTime(duration)}`}
            style={{
              backgroundImage: `linear-gradient(90deg, #ffffff ${progress}%, rgba(255, 255, 255, 0.25) ${progress}%)`,
            }}
            className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/70 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-track]:bg-transparent [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow"
          />
          <span className="shrink-0 whitespace-nowrap font-mono text-[11px] tabular-nums text-white/85 sm:text-xs">
            {formatElapsed(currentTime, duration)} / -{formatTime(Math.max(0, duration - currentTime))}
          </span>
          {fullscreenSupported && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? `Exit fullscreen ${title}` : `Enter fullscreen ${title}`}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95 motion-reduce:transition-none"
            >
              {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
