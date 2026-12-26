'use client';

import { useEffect, useState } from 'react';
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

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={settings.title || 'Cookies'}
      className="fixed inset-x-3 bottom-3 z-[70] mx-auto w-auto max-w-[640px] rounded-2xl border border-hairline bg-surface-pearl p-4 shadow-xl sm:inset-x-auto sm:right-5 sm:bottom-5"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Cookie size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-semibold text-ink">{settings.title || 'Cookies on intCP'}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted-80">{settings.message}</p>
          <div className="mt-3 flex flex-wrap gap-2">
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
          </div>
        </div>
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
  );
}
