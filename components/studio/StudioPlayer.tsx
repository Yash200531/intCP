'use client';

/*
 * Studio player: same conventions as components/manim/ManimPlayer
 * (small centre triangle, controls in a reserved strip below the
 * stage — never over the animation — scrubber, elapsed / total,
 * element fullscreen where supported, pause off-screen), driven by
 * the Studio scene's own duration and playback rate instead of a
 * slug's fixed timeline.
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Maximize, Minimize, Pause, Play, RotateCcw } from 'lucide-react';

function formatTime(totalSeconds: number): string {
  const seconds = Math.round(totalSeconds);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

function formatElapsed(current: number, duration: number): string {
  if (current >= duration - 0.05) return formatTime(duration);
  const seconds = Math.floor(current);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

interface Props {
  title: string;
  duration: number;
  rate: number;
  autoPlay: boolean;
  /** Stage ratio like '16 / 9'; the 16:9 scene letterboxes inside it. */
  aspect?: string;
  render: (time: number) => ReactNode;
}

export default function StudioPlayer({ title, duration, rate, autoPlay, aspect = '16 / 9', render }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef(0);
  const [time, setTime] = useState(0);
  // The workspace remounts this player (key={resetId}) per Run/template
  // switch, so initial state doubles as the reset: autoPlay runs at 0,
  // otherwise the cover frame shows paused.
  const [playing, setPlaying] = useState(autoPlay);
  const [started, setStarted] = useState(autoPlay);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(false);

  // Cover frame: early in the first animation step.
  const posterTime = Math.min(1.2, duration * 0.3);
  const sceneTime = started ? time : posterTime;

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last: number | null = null;
    const tick = (ts: number) => {
      if (last === null) last = ts;
      const dt = (ts - last) / 1000;
      last = ts;
      const next = timeRef.current + dt * rate;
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
  }, [playing, duration, rate]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => !entry.isIntersecting)) setPlaying(false);
    }, { threshold: 0.15 });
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
        if (result && typeof result.catch === 'function') void result.catch(() => undefined);
      }
    } catch {
      /* Unsupported or rejected: stay in normal view. */
    }
  }, []);

  const togglePlay = useCallback(() => {
    if (playing) {
      setPlaying(false);
      return;
    }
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

  const ended = started && !playing && time >= duration;
  const currentTime = started ? time : 0;
  const progress = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const playLabel = playing ? `Pause ${title}` : ended ? `Replay ${title}` : `Play ${title}`;

  return (
    <div
      ref={containerRef}
      data-studio-player=""
      className={`studio-player relative isolate flex flex-col overflow-hidden bg-black text-white ${isFullscreen ? 'h-full' : ''}`}
    >
      <div
        className={`relative w-full ${isFullscreen ? 'min-h-0 flex-1' : ''}`}
        style={isFullscreen ? undefined : { aspectRatio: aspect }}
        role="img"
        aria-label={`${title} animation`}
      >
        <div className="absolute inset-0">{render(sceneTime)}</div>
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
      <div className="relative z-30 shrink-0 border-t border-white/10 bg-black px-3 pb-2.5 pt-2 sm:px-4">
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
            className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/70 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-track]:bg-transparent [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:shadow"
          />
          <span className="shrink-0 whitespace-nowrap font-mono text-[11px] tabular-nums text-white/85 sm:text-xs">
            {formatElapsed(currentTime, duration)} / {formatTime(duration)}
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
