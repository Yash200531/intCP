'use client';

import { useEffect, useState } from 'react';
import type { TinySearchApiResponse, TinySearchResult } from '@/lib/tinysearch';

interface ExternalResourcesProps {
  slug: string;
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'hidden' }
  | { kind: 'ready'; results: TinySearchResult[] };

/**
 * "Further reading" — live web resources for this problem's pattern,
 * fetched from the server-side TinySearch route (`/api/tinysearch`).
 *
 * Graceful degradation is intentional: while TinySearch is not configured
 * (no server-side TINYFISH_API_KEY), on upstream error, or when there are
 * no results, this section renders nothing rather than fake links.
 */
export default function ExternalResources({ slug }: ExternalResourcesProps) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(
          `/api/tinysearch?slug=${encodeURIComponent(slug)}`,
          { signal: controller.signal, headers: { Accept: 'application/json' } },
        );
        const data = (await response.json().catch(() => null)) as TinySearchApiResponse | null;

        const safeResults = Array.isArray(data?.results)
          ? data.results.filter(
              (r) => typeof r?.url === 'string' && /^https?:\/\//i.test(r.url),
            )
          : [];

        if (response.ok && data?.status === 'ok' && safeResults.length > 0) {
          setState({ kind: 'ready', results: safeResults });
        } else {
          setState({ kind: 'hidden' });
        }
      } catch {
        if (!controller.signal.aborted) setState({ kind: 'hidden' });
      }
    }

    void load();
    return () => controller.abort();
  }, [slug]);

  if (state.kind === 'hidden') return null;

  return (
    <section id="further-reading" className="scroll-mt-24 mb-12" aria-label="Further reading">
      <h2 className="mb-2 text-2xl font-semibold text-ink">Further Reading</h2>
      <hr className="mb-2 border-hairline" />
      <p className="mb-6 text-sm text-ink-muted-48">
        Live web resources for this pattern, powered by TinySearch.
      </p>

      {state.kind === 'loading' ? (
        <p className="text-sm text-ink-muted-48">Searching the web…</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {state.results.map((result) => (
            <li
              key={result.url}
              className="rounded-lg border border-hairline bg-surface-pearl p-5 shadow-sm"
            >
              <a
                href={result.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[15px] font-medium text-primary transition-colors hover:text-primary-focus"
              >
                {result.title}
              </a>
              {result.snippet && (
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-muted-80">
                  {result.snippet}
                </p>
              )}
              <p className="mt-2 truncate text-xs text-ink-muted-48">{result.siteName}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
