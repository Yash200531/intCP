'use client';

// Route-level error boundary for every segment below the root layout.
// Deploys rebuild `.next` in place (old content-hashed chunks vanish)
// and restart the server, so a tab running the previous build can fail
// the next navigation's chunk/RSC load. Without a boundary Next shows
// its bare default "This page couldn't load" page. Load failures here
// reload once (guarded, never loops); anything else offers reset().

import { useEffect, type CSSProperties } from 'react';

const RELOAD_KEY = 'intcp:chunk-reload-at';

function isLoadFailure(error: Error): boolean {
  const text = `${error?.name ?? ''} ${error?.message ?? ''}`;
  return /chunk|dynamically imported|Failed to fetch|_next\/static|network/i.test(text);
}

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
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
      // Storage unavailable: fall through to the manual retry below.
    }
  }, [loadFailure]);

  return (
    <div style={wrap}>
      <div style={card}>
        <p style={eyebrow}>intCP</p>
        <h1 style={title}>This page couldn&apos;t load</h1>
        <p style={body}>
          {loadFailure
            ? 'The site was updated while this tab was open, so part of the page could not be loaded. Reloading will pick up the latest version.'
            : 'Something went wrong loading this page. Try again, or reload if it keeps happening.'}
        </p>
        <div style={row}>
          <button type="button" onClick={() => reset()} style={primary}>
            Try again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={secondary}
          >
            Reload page
          </button>
        </div>
      </div>
    </div>
  );
}

const wrap: CSSProperties = {
  minHeight: '60vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '48px 20px',
};
const card: CSSProperties = {
  maxWidth: 440,
  width: '100%',
  textAlign: 'center',
};
const eyebrow: CSSProperties = {
  fontSize: 13,
  fontWeight: 700,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: '#f1601f',
  margin: '0 0 12px',
};
const title: CSSProperties = {
  fontSize: 28,
  fontWeight: 700,
  margin: '0 0 12px',
};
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
  color: 'inherit',
  border: '1px solid currentColor',
  borderRadius: 999,
  padding: '10px 22px',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
  opacity: 0.85,
};
