'use client';

import { useEffect, useRef, useState } from 'react';
import { Cookie, X } from 'lucide-react';

type PublicSettings = {
  enabled: boolean;
  title: string;
  message: string;
  acceptLabel: string;
  essentialLabel: string;
};

const STORAGE_KEY = 'intcp-cookie-choice';
export const COOKIE_SETTINGS_EVENT = 'intcp:open-cookie-settings';

export default function CookieBanner() {
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [visible, setVisible] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  // While the banner is up, publish its measured height as
  // --intcp-cookie-banner-h on <html> so the floating theme toggle
  // (.a1-tools in arclight.css) lifts above the banner instead of
  // sitting covered underneath it. Removed again on dismiss/unmount.
  useEffect(() => {
    if (!visible) return;
    const el = bannerRef.current;
    if (!el) return;
    const root = document.documentElement;
    const apply = () => {
      const next = `${el.offsetHeight}px`;
      if (root.style.getPropertyValue('--intcp-cookie-banner-h') !== next) {
        root.style.setProperty('--intcp-cookie-banner-h', next);
      }
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--intcp-cookie-banner-h');
    };
  }, [visible, settings]);

  useEffect(() => {
    let cancelled = false;
    const apply = (data: PublicSettings, force: boolean) => {
      if (cancelled) return;
      setSettings(data);
      if (!data.enabled) {
        setVisible(false);
        return;
      }
      let chosen = false;
      try {
        chosen = Boolean(localStorage.getItem(STORAGE_KEY));
      } catch {
        chosen = false;
      }
      setVisible(force || !chosen);
    };
    const fetchSettings = (force: boolean) => {
      fetch('/api/cookie-settings', { credentials: 'same-origin', cache: 'no-store' })
        .then((res) => (res.ok ? (res.json() as Promise<PublicSettings>) : null))
        .then((data) => {
          if (data) apply(data, force);
        })
        .catch(() => {
          if (!cancelled) setVisible(false);
        });
    };
    fetchSettings(false);
    const reopen = () => fetchSettings(true);
    window.addEventListener(COOKIE_SETTINGS_EVENT, reopen);
    return () => {
      cancelled = true;
      window.removeEventListener(COOKIE_SETTINGS_EVENT, reopen);
    };
  }, []);

  function choose(choice: 'all' | 'essential') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ choice, at: new Date().toISOString() }));
    } catch {
      // Private mode etc.: selection still hides the banner for this view.
    }
    setVisible(false);
  }

  if (!visible || !settings?.enabled) return null;

  // Slim bottom bar (not a tall corner card): it sits flush at the
  // very bottom of the viewport so it never covers the hero search
  // button or mid-page stages/cards on first visit.
  return (
    <div
      ref={bannerRef}
      role="dialog"
      aria-live="polite"
      aria-label={settings.title || 'Cookies'}
      className="fixed inset-x-0 bottom-0 z-[70] border-t border-hairline bg-surface-pearl/95 shadow-[0_-10px_36px_rgba(28,20,12,0.14)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-container flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6 sm:py-3">
        <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary sm:inline-flex">
          <Cookie size={16} aria-hidden="true" />
        </span>
        <p className="min-w-0 flex-1 text-sm leading-snug text-ink-muted-80">
          <span className="font-display font-semibold text-ink">{settings.title || 'Cookies on intCP'}</span>
          {settings.message ? <> — {settings.message}</> : null}
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => choose('all')}
            className="inline-flex h-9 items-center rounded-pill bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {settings.acceptLabel || 'Accept all'}
          </button>
          <button
            type="button"
            onClick={() => choose('essential')}
            className="inline-flex h-9 items-center rounded-pill border border-hairline bg-surface-pearl px-4 text-sm font-medium text-ink transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {settings.essentialLabel || 'Essential only'}
          </button>
          <button
            type="button"
            aria-label="Close cookie banner"
            onClick={() => choose('essential')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted-80 transition-colors hover:bg-canvas-parchment hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
