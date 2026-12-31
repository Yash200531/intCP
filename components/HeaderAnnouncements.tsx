'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Megaphone, X } from 'lucide-react';
import { useSession } from '@/components/auth/useSession';
import { PLAYGROUND_ENTRY_PATH } from '@/lib/playground-entry-path';

type AnnouncementItem = {
  text: string;
  href: '/manim' | '/playground' | null;
};

type PublicAnnouncements = {
  enabled: boolean;
  welcomeText: string;
  announcements: Array<string | AnnouncementItem>;
};

const DEFAULT_FEATURE_TEXTS: Record<string, AnnouncementItem['href']> = {
  'Watch every Manim animation in one place — open Manim': '/manim',
  'Run Java in the browser Playground — open Playground': '/playground',
};

/**
 * Normalize one announcement from the API (current { text, href } items
 * or legacy plain strings). Only /manim and /playground may become
 * links; legacy text links only when it is one of the two default
 * feature messages, everything else stays plain text.
 */
function normalizeAnnouncement(value: string | AnnouncementItem): AnnouncementItem | null {
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text) return null;
    return { text, href: DEFAULT_FEATURE_TEXTS[text] ?? null };
  }
  const text = typeof value?.text === 'string' ? value.text.trim() : '';
  if (!text) return null;
  const href = value.href === '/manim' || value.href === '/playground' ? value.href : DEFAULT_FEATURE_TEXTS[text] ?? null;
  return { text, href };
}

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
 * in a loop (no slot when there are none). Feature announcements
 * for Manim / Playground render as real links to /manim and
 * /playground with a hover/focus affordance; while the pointer or
 * keyboard focus is on that link itself rotation holds so it can
 * be clicked, then resumes when it leaves. It closes on a second click, Esc, an outside click and the
 * parent's route-change reset; the slide is disabled under
 * prefers-reduced-motion (motion-safe only), and box hover alone
 * never pauses rotation. The config is re-fetched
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
  // True only while the pointer/keyboard focus rests on the visible
  // feature link itself, so that one item holds still to be clicked.
  // Releasing it (leave/blur/close) resumes rotation immediately.
  const [linkHeld, setLinkHeld] = useState(false);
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
      ? data.announcements
          .map((m) => normalizeAnnouncement(m))
          .filter((m): m is AnnouncementItem => m !== null)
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
    (max, message) => Math.max(max, Math.ceil(message.text.length / 36)),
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
              ? json.announcements.filter(
                  (m): m is string | AnnouncementItem =>
                    (typeof m === 'string' && m.length > 0) ||
                    (m !== null && typeof m === 'object' && typeof (m as AnnouncementItem).text === 'string'),
                )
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

  // Clear any link hold when the box closes (render-time adjustment,
  // the same pattern Navigation uses for its route-change reset).
  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (!open) setLinkHeld(false);
  }

  // Auto-rotate the single announcement slot while the box is open,
  // looping back to the first. Hovering the box in general does NOT
  // pause it (that was the reported stall); only resting on the
  // feature link itself holds that item so it can be clicked, and
  // rotation resumes as soon as the pointer/focus leaves the link.
  // Reduced motion only drops the fade, the messages still advance.
  // Inert with fewer than two announcements.
  // Deps are primitives only, so a config refetch (new data object,
  // same count) does not reset the timer.
  useEffect(() => {
    if (!open || announcementCount < 2 || linkHeld) return;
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
  }, [open, announcementCount, linkHeld]);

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
                {activeAnnouncement.href ? (
                  <Link
                    key={activeIndex}
                    href={activeAnnouncement.href === '/playground' ? PLAYGROUND_ENTRY_PATH : activeAnnouncement.href}
                    prefetch={activeAnnouncement.href === '/playground' ? false : undefined}
                    data-announcement-link={activeAnnouncement.href}
                    onMouseEnter={() => setLinkHeld(true)}
                    onMouseLeave={() => setLinkHeld(false)}
                    onFocus={() => setLinkHeld(true)}
                    onBlur={() => setLinkHeld(false)}
                    onClick={() => {
                      setLinkHeld(false);
                      onOpenChange(false);
                    }}
                    className="block cursor-pointer rounded-sm text-sm leading-snug text-ink no-underline transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    style={{
                      opacity: reducedMotion ? 1 : opacity,
                      transition: reducedMotion ? 'none' : `opacity ${FADE_MS}ms ease`,
                    }}
                  >
                    <span className="hover:[text-decoration-line:underline] hover:[text-underline-offset:3px]">
                      {activeAnnouncement.text}
                    </span>{' '}
                    <span aria-hidden="true" className="font-semibold">
                      →
                    </span>
                  </Link>
                ) : (
                  <p
                    key={activeIndex}
                    className="m-0 text-sm leading-snug text-ink"
                    style={{
                      opacity: reducedMotion ? 1 : opacity,
                      transition: reducedMotion ? 'none' : `opacity ${FADE_MS}ms ease`,
                    }}
                  >
                    {activeAnnouncement.text}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
