'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import type { TinySearchApiResponse, TinySearchResult } from '@/lib/tinysearch';
import styles from './ExternalResources.module.css';

interface ExternalResourcesProps {
  slug: string;
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'hidden' }
  | { kind: 'ready'; results: TinySearchResult[] };

const MARK_COLORS = ['#b45309', '#0f766e', '#1e40af', '#6d28d9', '#be185d', '#374151', '#15803d', '#c2410c'];

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function originOf(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
}

function publisherOf(result: TinySearchResult): string {
  return result.siteName?.trim() || hostnameOf(result.url) || result.title;
}

function markInitials(result: TinySearchResult): string {
  const words = publisherOf(result).split(/[^a-zA-Z0-9]+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return 'SR';
}

function markColor(result: TinySearchResult): string {
  const seed = `${publisherOf(result)} ${hostnameOf(result.url)}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return MARK_COLORS[Math.abs(hash) % MARK_COLORS.length];
}

/**
 * A source mark's face: the publisher's own logo/favicon, fetched from
 * the publisher's origin through the same-origin /api/source-icon route
 * (which reads the icon the publisher declares, then standard root
 * favicon paths). If the publisher serves no usable icon, the route
 * 404s and this renders nothing, leaving the initials underneath as
 * that mark's fallback. The white face keeps transparent/dark logos
 * readable in both themes.
 */
function SourceLogo({ result }: { result: TinySearchResult }) {
  const [failed, setFailed] = useState(false);
  const origin = originOf(result.url);
  if (failed || !origin) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden rounded-full bg-white shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]"
    >
      {/* Same-origin icon route; next/image would need remote patterns. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/source-icon?origin=${encodeURIComponent(origin)}`}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        draggable={false}
        onLoad={(event) => {
          if (event.currentTarget.naturalWidth === 0) setFailed(true);
        }}
        onError={() => setFailed(true)}
        className="h-full w-full object-contain p-1"
      />
    </span>
  );
}

/**
 * "Further reading" — live web resources for this problem's pattern,
 * fetched from the server-side TinySearch route (`/api/tinysearch`).
 *
 * Graceful degradation is intentional: while TinySearch is not configured
 * (no server-side TINYFISH_API_KEY), on upstream error, or when there are
 * no results, this section renders nothing rather than fake links.
 *
 * Presentation: an own-code source stack. Each mark shows the
 * publisher's own logo/favicon (initials only when a publisher serves
 * none). Collapsed, it is a compact pill
 * of overlapping source marks beside a "{n} Sources" label; selecting a
 * mark (or the label) opens a preview surface with separated marks,
 * previous/next controls, and the selected source's publisher, title,
 * excerpt, and link in a new tab.
 */
export default function ExternalResources({ slug }: ExternalResourcesProps) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const panelId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  // Fetch starts only when the section nears the viewport: the section
  // sits far below the fold on walkthroughs, so fetching on mount spent
  // bandwidth/API quota competing with the page's own assets.
  const [wanted, setWanted] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const markRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Reset the stack when navigating to a different problem (render-time
  // adjustment, so no effect-driven cascading render).
  const [prevSlug, setPrevSlug] = useState(slug);
  if (prevSlug !== slug) {
    setPrevSlug(slug);
    setOpen(false);
    setActiveIndex(0);
    setWanted(false);
  }

  useEffect(() => {
    if (wanted) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setWanted(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setWanted(true);
          observer.disconnect();
        }
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [slug, wanted]);

  useEffect(() => {
    if (!wanted) return;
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
  }, [slug, wanted]);

  if (state.kind === 'hidden') return null;

  const results = state.kind === 'ready' ? state.results : [];
  const active = results.length > 0 ? results[Math.min(activeIndex, results.length - 1)] : null;

  function selectSource(index: number, focus = false) {
    setActiveIndex(index);
    setOpen(true);
    if (focus) {
      requestAnimationFrame(() => markRefs.current[index]?.focus());
    }
  }

  function closeStack(returnFocus = false) {
    setOpen(false);
    if (returnFocus) {
      requestAnimationFrame(() => toggleRef.current?.focus());
    }
  }

  function handleMarksKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    const rawIndex = target.dataset?.sourceIndex;
    if (rawIndex === undefined || results.length === 0) return;
    const index = Number(rawIndex);
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % results.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + results.length) % results.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = results.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    selectSource(nextIndex, true);
  }

  function handleStackKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      closeStack(true);
    }
  }

  const navButtonClass =
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted-48 transition-colors hover:bg-secondary hover:text-ink disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

  return (
    <section ref={sectionRef} id="further-reading" className="scroll-mt-24 mb-12" aria-label="Further reading">
      <h2 className="mb-2 text-[22px] font-semibold tracking-tight text-ink">Further Reading</h2>
      <hr className="mb-2 border-hairline" />
      <p className="mb-6 text-sm text-ink-muted-48">
        Live web resources for this pattern, powered by TinySearch.
      </p>

      {state.kind === 'loading' || !active ? (
        wanted ? (
          <p className="text-sm text-ink-muted-48">Searching the web…</p>
        ) : null
      ) : (
        <div
          data-source-stack
          onKeyDown={handleStackKeyDown}
          className={`docs-card w-full max-w-[28rem] p-3 transition-[border-radius] duration-300 ease-out motion-reduce:transition-none sm:p-3.5 ${
            open ? 'rounded-[22px]' : 'rounded-full'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="TinySearch sources"
              onKeyDown={handleMarksKeyDown}
              className={`flex flex-wrap items-center ${open ? 'pb-1.5' : ''}`}
            >
              {results.map((result, index) => {
                const isActive = open && index === Math.min(activeIndex, results.length - 1);
                return (
                  <button
                    key={result.url}
                    ref={(el) => {
                      markRefs.current[index] = el;
                    }}
                    type="button"
                    data-source-index={index}
                    onClick={() => selectSource(index)}
                    onFocus={() => setFocusedIndex(index)}
                    onBlur={() => setFocusedIndex((current) => (current === index ? null : current))}
                    aria-label={`View source ${index + 1} of ${results.length}: ${result.title} from ${publisherOf(result)}`}
                    aria-current={isActive ? 'true' : undefined}
                    title={`${publisherOf(result)} — ${result.title}`}
                    style={{
                      backgroundColor: markColor(result),
                      marginLeft: index === 0 ? 0 : open ? 8 : -10,
                      zIndex: focusedIndex === index ? 20 : index + 1,
                      boxShadow: '0 0 0 2px var(--surface-pearl)',
                    }}
                    className={`relative flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full text-[10px] font-bold sm:h-[34px] sm:w-[34px] sm:text-[11px] tracking-wide text-white transition-[margin,transform] duration-300 ease-out motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      isActive ? 'scale-110' : ''
                    }`}
                  >
                    <span aria-hidden="true">{markInitials(result)}</span>
                    <SourceLogo result={result} />
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-1.5 left-1/2 h-[3px] w-5 -translate-x-1/2 rounded-full bg-primary"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {open && (
              <div className="ml-auto flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  aria-label="Previous source"
                  disabled={activeIndex <= 0}
                  onClick={() => selectSource(Math.max(0, activeIndex - 1))}
                  className={navButtonClass}
                >
                  <ChevronLeft className="h-[17px] w-[17px]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next source"
                  disabled={activeIndex >= results.length - 1}
                  onClick={() => selectSource(Math.min(results.length - 1, activeIndex + 1))}
                  className={navButtonClass}
                >
                  <ChevronRight className="h-[17px] w-[17px]" aria-hidden="true" />
                </button>
              </div>
            )}

            <button
              ref={toggleRef}
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => (open ? closeStack(false) : setOpen(true))}
              className={`flex shrink-0 items-center gap-2 rounded-full text-sm font-medium text-ink transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary ${
                open ? 'ml-auto pl-1' : 'ml-1 pr-1.5'
              }`}
            >
              {!open && <span>{results.length} Sources</span>}
              {open ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div
            id={panelId}
            aria-hidden={!open}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
              open ? 'visible opacity-100' : 'invisible opacity-0'
            }`}
            style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
          >
            <div className="min-h-0 overflow-hidden">
              <div
                key={active.url}
                className={`${styles.preview} mt-3 rounded-xl border border-border bg-muted/50 p-4`}
              >
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <p className="truncate text-xs font-medium text-ink-muted-48">{publisherOf(active)}</p>
                  <p className="shrink-0 text-xs tabular-nums text-ink-muted-48">
                    {Math.min(activeIndex, results.length - 1) + 1} / {results.length}
                  </p>
                </div>
                <a
                  href={active.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-2 text-[15px] font-semibold leading-snug text-ink transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  <span className="line-clamp-3">{active.title}</span>
                  <ArrowUpRight
                    className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted-48 transition-colors group-hover:text-primary"
                    aria-hidden="true"
                  />
                </a>
                {active.snippet && (
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-muted-80 sm:line-clamp-3">
                    {active.snippet}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
