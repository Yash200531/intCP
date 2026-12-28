'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { useSession } from '@/components/auth/useSession';

type PublicAnnouncements = {
  enabled: boolean;
  welcomeText: string;
  announcements: string[];
  updatedAt: string | null;
};

const REFRESH_MS = 60_000;
const ROTATE_MS = 6_000;
const FADE_MS = 250;

/**
 * Footer announcement banner (sitewide, in-flow above the footer).
 *
 * Signed-in users only: the config is not even fetched until the
 * session resolves authenticated, so signed-out visitors never see
 * (or flash) the banner. Content comes from
 * /api/announcement-settings (admin-editable at /admin): a welcome
 * line first, then any announcements, rotating
 * gently. Rotation pauses on hover/focus and is disabled entirely
 * under prefers-reduced-motion. The config is re-fetched every minute,
 * on window focus and when the tab becomes visible again, so an admin
 * edit reaches open pages without a manual reload. Messages are
 * rendered as plain React text only — never HTML.
 */
export default function AnnouncementBanner() {
  const [data, setData] = useState<PublicAnnouncements | null>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [opacity, setOpacity] = useState(1);
  const fadeTimer = useRef<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const session = useSession();
  const signedIn = session.status === 'authenticated' && session.user !== null;

  const messages =
    data?.enabled === true
      ? [data.welcomeText, ...data.announcements].filter((m) => typeof m === 'string' && m.length > 0)
      : [];
  const messageCount = messages.length;
  const activeIndex = messageCount === 0 ? 0 : Math.min(index, messageCount - 1);

  // Initial load + periodic/focus refresh so admin edits appear live.
  // (Same fetch-in-effect shape as CookieBanner.)
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    const fetchConfig = () => {
      fetch('/api/announcement-settings', { credentials: 'same-origin', cache: 'no-store' })
        .then((res) => (res.ok ? (res.json() as Promise<Partial<PublicAnnouncements>>) : null))
        .then((json) => {
          if (cancelled || !json) return;
          setData({
            enabled: json.enabled === true,
            welcomeText: typeof json.welcomeText === 'string' ? json.welcomeText : '',
            announcements: Array.isArray(json.announcements)
              ? json.announcements.filter((m): m is string => typeof m === 'string' && m.length > 0)
              : [],
            updatedAt: typeof json.updatedAt === 'string' ? json.updatedAt : null,
          });
        })
        .catch(() => {
          // Keep the last good config on a transient fetch failure.
        });
    };
    fetchConfig();
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const applyMotion = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', applyMotion);
    const onFocus = () => fetchConfig();
    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchConfig();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    const poll = window.setInterval(fetchConfig, REFRESH_MS);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(poll);
      mq.removeEventListener?.('change', applyMotion);
    };
  }, [signedIn]);

  const swapTo = useCallback(
    (next: number) => {
      if (reducedMotion) {
        setIndex(next);
        setOpacity(1);
        return;
      }
      setOpacity(0);
      if (fadeTimer.current) window.clearTimeout(fadeTimer.current);
      fadeTimer.current = window.setTimeout(() => {
        setIndex(next);
        setOpacity(1);
      }, FADE_MS);
    },
    [reducedMotion],
  );

  // Gentle rotation, paused on hover/focus and off for reduced motion.
  useEffect(() => {
    if (paused || reducedMotion || messageCount < 2) return;
    const id = window.setInterval(() => {
      setOpacity(0);
      if (fadeTimer.current) window.clearTimeout(fadeTimer.current);
      fadeTimer.current = window.setTimeout(() => {
        setIndex((i) => (messageCount === 0 ? 0 : (i + 1) % messageCount));
        setOpacity(1);
      }, FADE_MS);
    }, ROTATE_MS);
    return () => {
      window.clearInterval(id);
      if (fadeTimer.current) window.clearTimeout(fadeTimer.current);
    };
  }, [paused, reducedMotion, messageCount]);

  if (!signedIn || !data?.enabled || messageCount === 0) return null;

  const pause = () => setPaused(true);
  const resume = () => setPaused(false);

  return (
    <div
      role="region"
      aria-label="Announcements"
      data-announcement-banner
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
      className="relative z-10 border-t border-hairline bg-primary/[0.06]"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center gap-1.5 px-4 py-2.5 sm:px-6">
        {/* Reserved height: the strip keeps its size while messages rotate. */}
        <div className="flex min-h-[2.75rem] items-center justify-center gap-2.5 text-center sm:min-h-[1.625rem]">
          <Megaphone size={16} aria-hidden="true" className="shrink-0 text-primary" />
          <p
            className="m-0 text-sm leading-snug text-ink"
            style={{
              opacity: reducedMotion ? 1 : opacity,
              transition: reducedMotion ? 'none' : `opacity ${FADE_MS}ms ease`,
            }}
          >
            {messages[activeIndex]}
          </p>
        </div>
        {messageCount > 1 && (
          <div className="flex items-center gap-1.5">
            {messages.map((m, i) => (
              <button
                key={i}
                type="button"
                onClick={() => swapTo(i)}
                aria-label={`Show announcement ${i + 1} of ${messageCount}`}
                aria-current={i === activeIndex}
                className={`h-2 w-2 cursor-pointer rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  i === activeIndex ? 'bg-primary' : 'bg-primary/30 hover:bg-primary/60'
                }`}
              >
                <span className="sr-only">{m}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
