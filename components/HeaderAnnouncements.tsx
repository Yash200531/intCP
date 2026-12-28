'use client';

import { useEffect, useRef, useState } from 'react';
import { Megaphone, X } from 'lucide-react';
import { useSession } from '@/components/auth/useSession';

type PublicAnnouncements = {
  enabled: boolean;
  welcomeText: string;
  announcements: string[];
};

const REFRESH_MS = 60_000;
const ROTATE_MS = 6_000;
const FADE_MS = 250;
const PANEL_ID = 'header-announcements-panel';

/**
 * Signed-in header announcements entry.
 *
 * Renders nothing until the session resolves authenticated and the
 * shared announcement config (/api/announcement-settings, admin-
 * editable at /admin) reports
 * enabled content, so signed-out visitors get no entry and no fetch.
 * Clicking the megaphone toggles a small slide-down box under the
 * header: the welcome is pinned at the top and below it a single
 * announcement slot auto-rotates through the admin announcements
 * in a loop (plain text only, no slot when there are none). It closes on a second click, Esc, an outside click and the
 * parent's route-change reset; the slide is disabled under
 * prefers-reduced-motion (motion-safe only), and rotation never
 * pauses on hover/focus while the box is open. The config is re-fetched
 * every minute, on window focus and when the tab becomes visible
 * again, so admin edits appear without a manual reload.
 */
export default function HeaderAnnouncements({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [data, setData] = useState<PublicAnnouncements | null>(null);
  const [index, setIndex] = useState(0);
  const [opacity, setOpacity] = useState(1);
  const fadeTimer = useRef<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const session = useSession();
  const signedIn = session.status === 'authenticated' && session.user !== null;
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const welcome =
    data?.enabled === true && typeof data.welcomeText === 'string' ? data.welcomeText.trim() : '';
  const announcements =
    data?.enabled === true
      ? data.announcements.filter((m) => typeof m === 'string' && m.trim().length > 0).map((m) => m.trim())
      : [];
  const announcementCount = announcements.length;
  const activeIndex = announcementCount === 0 ? 0 : Math.min(index, announcementCount - 1);
  const activeAnnouncement = announcements[activeIndex];
  // Fixed reserved height for the announcement slot, sized once from the
  // longest current announcement (text-sm leading-snug = 1.25rem/line,
  // ~36 chars/line assumed so narrow phones still fit). The slot keeps
  // this exact height while messages rotate, so the box never jumps
  // between short and long messages; min-height (not a clipping height)
  // lets a rare longer wrap expand minimally instead of being cut off.
  const longestAnnouncementLines = announcements.reduce(
    (max, message) => Math.max(max, Math.ceil(message.length / 36)),
    1,
  );
  const announcementSlotMinHeight = `${Math.min(Math.max(longestAnnouncementLines, 1), 6) * 1.25}rem`;
  const showEntry = signedIn && data?.enabled === true && (welcome.length > 0 || announcementCount > 0);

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

  // If a refresh disables/empties the content while open, close so a
  // later re-enable does not pop the box back open on its own.
  useEffect(() => {
    if (open && data !== null && !showEntry) onOpenChange(false);
  }, [open, data, showEntry, onOpenChange]);

  // Esc and outside clicks close; Esc returns focus to the toggle.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const wrap = wrapRef.current;
      if (wrap && !wrap.contains(event.target as Node)) onOpenChange(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onOpenChange(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onOpenChange]);

  // Auto-rotate the single announcement slot while the box is open,
  // looping back to the first. Rotation never pauses on hover/focus:
  // the pointer resting over the opened box must not freeze it (that
  // was the reported stall). Reduced motion only drops the fade, the
  // messages still advance. Inert with fewer than two announcements.
  // Deps are primitives only, so a config refetch (new data object,
  // same count) does not reset the timer.
  useEffect(() => {
    if (!open || announcementCount < 2) return;
    const id = window.setInterval(() => {
      setOpacity(0);
      if (fadeTimer.current) window.clearTimeout(fadeTimer.current);
      fadeTimer.current = window.setTimeout(() => {
        setIndex((i) => (i + 1) % announcementCount);
        setOpacity(1);
      }, FADE_MS);
    }, ROTATE_MS);
    return () => {
      window.clearInterval(id);
      if (fadeTimer.current) window.clearTimeout(fadeTimer.current);
      // Never leave the slot faded out if cleanup interrupts a fade.
      setOpacity(1);
    };
  }, [open, announcementCount]);

  if (!showEntry) return null;

  const close = () => {
    onOpenChange(false);
    buttonRef.current?.focus();
  };

  return (
    <div ref={wrapRef} className="relative inline-flex">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-label="Announcements"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-pill border shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
          open
            ? 'border-primary bg-primary/[0.08] text-primary'
            : 'border-hairline bg-surface-pearl text-ink hover:border-primary hover:text-primary'
        }`}
      >
        <Megaphone size={16} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={PANEL_ID}
          role="region"
          aria-label="Announcements"
          data-header-announcements
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(92vw,380px)] origin-top-right rounded-2xl border border-hairline bg-canvas p-4 shadow-xl motion-safe:[animation:slideDown_220ms_ease_both] sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="m-0 flex items-center gap-2 text-sm font-semibold text-ink">
              <Megaphone size={15} aria-hidden="true" className="shrink-0 text-primary" />
              Announcements
            </p>
            <button
              type="button"
              onClick={close}
              aria-label="Close announcements"
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-muted-80 transition-colors hover:bg-primary/[0.08] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
          {welcome && (
            <div className="mt-3">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-primary">
                Welcome
              </span>
              <p className="m-0 text-sm leading-snug text-ink">{welcome}</p>
            </div>
          )}
          {activeAnnouncement && (
            <div className={welcome ? 'mt-3 border-t border-hairline pt-3' : 'mt-3'}>
              <div className="mb-1 flex items-center justify-between gap-3">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                  Announcement
                </span>
                {announcementCount > 1 && (
                  <span className="text-[11px] text-ink-muted-80">
                    {activeIndex + 1} of {announcementCount}
                  </span>
                )}
              </div>
              {/* Fixed reserved height sized to the longest announcement:
                  the slot keeps its size while messages rotate. */}
              <div
                data-announcement-slot
                className="overflow-y-auto"
                style={{ minHeight: announcementSlotMinHeight, maxHeight: '7.5rem' }}
              >
                <p
                  key={activeIndex}
                  className="m-0 text-sm leading-snug text-ink"
                  style={{
                    opacity: reducedMotion ? 1 : opacity,
                    transition: reducedMotion ? 'none' : `opacity ${FADE_MS}ms ease`,
                  }}
                >
                  {activeAnnouncement}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
