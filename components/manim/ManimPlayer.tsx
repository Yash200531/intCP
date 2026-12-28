'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Maximize, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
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
};

/** One spoken line, fired when the timeline reaches `start` seconds. */
export interface ManimNarrationCue {
  start: number;
  text: string;
}

interface ManimPlayerProps {
  slug: string;
  title: string;
  durationSeconds: number;
  /**
   * Optional spoken narration synced to the timeline (browser
   * speechSynthesis, no audio file). No current embed passes this;
   * every player stays silent.
   */
  narration?: readonly ManimNarrationCue[];
}

/**
 * Plays a client-side Manim scene in the browser: no video file is
 * fetched. Playback never auto-starts (like the old preload="none"
 * videos, and friendlier to reduced-motion): the visitor presses play,
 * can pause/replay/scrub, and playback pauses itself when the player
 * scrolls off-screen or the tab is hidden. Scrubbing also lets
 * reduced-motion visitors step through frame by frame.
 */
export default function ManimPlayer({ slug, title, durationSeconds, narration }: ManimPlayerProps) {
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
  const [muted, setMuted] = useState(false);
  // True only on the client when this player carries narration and the
  // browser can speak; the server snapshot is false so SSR/hydration agree.
  const speechSupported = useSyncExternalStore(
    (onStoreChange) => {
      if (!narration || !('speechSynthesis' in window)) return () => undefined;
      window.speechSynthesis.addEventListener('voiceschanged', onStoreChange);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', onStoreChange);
    },
    () => !!narration && 'speechSynthesis' in window,
    () => false,
  );
  const spokenCueRef = useRef(-1);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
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

  // Optional narration (second Cyclic teaching cut only): pick a deep
  // male English voice when the browser offers one, else its default.
  // Lines are short spoken sentences at a slower rate, per the skill's
  // 120-150 words/min pacing. Nothing is spoken before Play is pressed:
  // the cue effect below only runs while playing.
  useEffect(() => {
    if (!narration || !('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const maleHints = [
        'male', 'david', 'daniel', 'alex', 'fred', 'george', 'arthur',
        'brian', 'christopher', 'eric', 'guy', 'roger', 'ryan',
      ];
      let best: SpeechSynthesisVoice | null = null;
      let bestScore = -1;
      for (const voice of window.speechSynthesis.getVoices()) {
        if (!voice.lang.toLowerCase().startsWith('en')) continue;
        const name = voice.name.toLowerCase();
        let score = 0;
        maleHints.forEach((hint, i) => {
          if (name.includes(hint)) score = Math.max(score, 20 - i);
        });
        if (voice.default) score += 2;
        if (voice.localService) score += 1;
        if (score > bestScore) {
          bestScore = score;
          best = voice;
        }
      }
      voiceRef.current = best;
    };
    pickVoice();
    window.speechSynthesis.addEventListener('voiceschanged', pickVoice);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', pickVoice);
      window.speechSynthesis.cancel();
      spokenCueRef.current = -1;
    };
  }, [narration]);

  // Pause, mute, scrub-backwards and unmount all stop/current-reset the
  // voice so the next Play speaks the line for the current shot.
  useEffect(() => {
    if (!narration || !('speechSynthesis' in window)) return;
    if (!playing || muted) {
      window.speechSynthesis.cancel();
      spokenCueRef.current = -1;
    }
  }, [narration, playing, muted]);

  // Speak the current shot's line when playback crosses into it. A seek
  // while playing changes the cue index, so the old line is cancelled
  // and the new shot's line starts instead of a stale queue playing out.
  useEffect(() => {
    if (!narration || !playing || muted || !('speechSynthesis' in window)) return;
    let cueIndex = -1;
    narration.forEach((cue, i) => {
      if (time >= cue.start) cueIndex = i;
    });
    if (cueIndex < 0 || cueIndex === spokenCueRef.current) return;
    spokenCueRef.current = cueIndex;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(narration[cueIndex].text);
    utterance.voice = voiceRef.current;
    utterance.lang = voiceRef.current?.lang ?? 'en-US';
    utterance.rate = 0.88;
    utterance.pitch = 0.85;
    utterance.volume = 1;
    synth.resume();
    synth.speak(utterance);
  }, [narration, playing, muted, time]);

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

  return (
    <div ref={containerRef} className="manim-player bg-black text-white">
      <div className="manim-player-stage aspect-video w-full" role="img" aria-label={`${title} animation`}>
        <Scene time={sceneTime} />
      </div>
      <div className="manim-player-controls flex items-center gap-3 border-t border-white/10 px-4 py-3">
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
          value={started ? time : 0}
          onChange={(event) => onScrub(Number(event.target.value))}
          aria-label={`${title} timeline`}
          className="min-w-0 flex-1 accent-emerald-400"
        />
        <span className="shrink-0 font-mono text-xs text-white/70">
          {formatElapsed(started ? time : 0, duration)} / {formatTime(duration)}
        </span>
        {narration && speechSupported && (
          <button
            type="button"
            onClick={() => setMuted((value) => !value)}
            aria-label={muted ? `Unmute narration for ${title}` : `Mute narration for ${title}`}
            aria-pressed={muted}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 motion-reduce:transition-none"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        )}
        {fullscreenSupported && (
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? `Exit fullscreen ${title}` : `Enter fullscreen ${title}`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 motion-reduce:transition-none"
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
