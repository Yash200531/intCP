'use client';

// Last-resort error page: renders only when the root layout itself
// fails, so it must ship its own <html>/<body> and all styling inline.
// Same recovery as app/error.tsx: load failures (stale chunks after a
// deploy, or a failed fetch during the restart window) reload once,
// guarded so it can never loop; manual Reload/Back otherwise.

import { useEffect, type CSSProperties } from 'react';

const RELOAD_KEY = 'intcp:chunk-reload-at';

function isLoadFailure(error: Error): boolean {
  const text = `${error?.name ?? ''} ${error?.message ?? ''}`;
  return /chunk|dynamically imported|Failed to fetch|_next\/static|network/i.test(text);
}

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
  reset?: () => void;
}) {
  const loadFailure = isLoadFailure(error);

  useEffect(() => {
    if (!loadFailure) return;
    try {
      const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
      if (Date.now() - last > 30_000) {
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
        window.location.reload();
      }
    } catch {
      // Storage unavailable: manual buttons below still work.
    }
  }, [loadFailure]);

  return (
    <html lang="en">
      <body style={page}>
        <div style={card}>
          <p style={eyebrow}>intCP</p>
          <h1 style={title}>This page couldn&apos;t load</h1>
          <p style={body}>
            {loadFailure
              ? 'The site was updated while this tab was open, so part of the page could not be loaded. Reloading will pick up the latest version.'
              : 'Something went wrong loading this page. Reload to try again, or go back.'}
          </p>
          <div style={row}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={primary}
            >
              Reload
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.history.length > 1) window.history.back();
                else window.location.href = '/';
              }}
              style={secondary}
            >
              Back
            </button>
          </div>
          {error?.digest ? (
            <p style={digest}>ERROR {error.digest}</p>
          ) : null}
        </div>
      </body>
    </html>
  );
}

const page: CSSProperties = {
  margin: 0,
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: '#141110',
  color: '#f5f4f1',
  fontFamily:
    'ui-sans-system, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  padding: '24px',
};
const card: CSSProperties = { maxWidth: 440, textAlign: 'center' };
const eyebrow: CSSProperties = {
  fontSize: 13,
  fontWeight: 700,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: '#f1601f',
  margin: '0 0 12px',
};
const title: CSSProperties = { fontSize: 28, margin: '0 0 12px' };
const body: CSSProperties = {
  fontSize: 15,
  lineHeight: 1.6,
  opacity: 0.75,
  margin: '0 0 24px',
};
const row: CSSProperties = {
  display: 'flex',
  gap: 12,
  justifyContent: 'center',
  flexWrap: 'wrap',
};
const primary: CSSProperties = {
  background: '#f1601f',
  color: '#fff',
  border: 'none',
  borderRadius: 999,
  padding: '10px 22px',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
};
const secondary: CSSProperties = {
  background: 'transparent',
  color: '#f5f4f1',
  border: '1px solid rgba(245,244,241,0.5)',
  borderRadius: 999,
  padding: '10px 22px',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
};
const digest: CSSProperties = {
  marginTop: 24,
  fontSize: 11,
  letterSpacing: '0.08em',
  opacity: 0.45,
};
