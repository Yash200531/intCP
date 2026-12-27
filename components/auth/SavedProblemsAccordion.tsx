'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import type { ProblemData } from '@/lib/problems';
import { COLLECTION_COVERS } from '@/lib/collection-covers';
import styles from './SavedProblemsAccordion.module.css';

export interface SavedGroupItem {
  problem: ProblemData;
}

export interface SavedGroup {
  id: string;
  name: string;
  description?: string;
  items: SavedGroupItem[];
}

interface Props {
  groups: SavedGroup[];
  removing: string | null;
  onRemove: (slug: string) => void;
}

function difficultyStyles(difficulty: ProblemData['difficulty']): string {
  switch (difficulty) {
    case 'Easy':
      return 'bg-green-100 border-green-200 text-green-800';
    case 'Medium':
      return 'bg-yellow-100 border-yellow-200 text-yellow-800';
    case 'Hard':
      return 'bg-red-100 border-red-200 text-red-800';
  }
}

/**
 * Saved problems grouped by collection as an accordion (interaction
 * modelled on the React Bits AccordionGallery: collapsed panels whose
 * imagery expands on hover/focus, reimplemented here in intCP's theme).
 *
 * Each collection starts collapsed: its header shows the cover
 * thumbnail, name and saved count. Expanding reveals that collection's
 * cover gallery (captioned, credited, self-hosted) and then its saved
 * problems with their existing links and remove control. A problem
 * that belongs to several collections appears under each of them —
 * removing it anywhere removes it everywhere, since the groups are
 * derived from the one saved list.
 */
export default function SavedProblemsAccordion({ groups, removing, onRemove }: Props) {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  function toggle(id: string) {
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {groups.map((group) => {
        const open = openIds.has(group.id);
        const covers = COLLECTION_COVERS[group.id] ?? [];
        const panelId = `${baseId}-panel-${group.id}`;
        const buttonId = `${baseId}-button-${group.id}`;
        const count = group.items.length;
        return (
          <section key={group.id} className="docs-card overflow-hidden">
            <h3 className="m-0">
              <button
                type="button"
                id={buttonId}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => toggle(group.id)}
                className="flex w-full items-center gap-4 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
              >
                {covers[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={covers[0].src}
                    alt=""
                    width={112}
                    height={84}
                    loading="lazy"
                    className="hidden h-11 w-16 shrink-0 rounded-lg object-cover sm:block"
                  />
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold leading-snug text-ink">
                      {group.name}
                    </span>
                    <span className="rounded-full border border-hairline bg-canvas-parchment px-2.5 py-0.5 text-xs font-medium text-ink-muted-80">
                      {count} saved
                    </span>
                  </span>
                  {group.description ? (
                    <span className="mt-1 hidden max-w-[640px] text-sm leading-relaxed text-ink-muted-80 md:block">
                      {group.description}
                    </span>
                  ) : null}
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className={`${styles.chevron} ${open ? styles.chevronOpen : ''} h-5 w-5 shrink-0 text-ink-muted-80`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 7.5 10 12.5 15 7.5" />
                </svg>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className={`${styles.panel} ${open ? styles.panelOpen : ''}`}
            >
              <div className={styles.panelInner}>
                <div className="border-t border-hairline px-5 py-4">
                  {covers.length > 0 ? (
                    <div className={styles.gallery} aria-label={`${group.name} cover gallery`}>
                      {covers.map((cover) => (
                        <figure key={cover.src} className={`${styles.galleryItem} m-0`}>
                          <div className="relative h-28 overflow-hidden rounded-xl sm:h-40">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={cover.src}
                              alt={cover.alt}
                              width={900}
                              height={675}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <figcaption className="mt-1.5 text-[11px] leading-snug text-ink-muted-80">
                            {cover.caption}{' '}
                            <a
                              href={cover.creditUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-ink-muted-48 underline decoration-hairline underline-offset-2 hover:text-primary"
                            >
                              Photo: {cover.credit}
                            </a>
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  ) : null}
                  <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
                    {group.items.map(({ problem }) => (
                      <li
                        key={problem.slug}
                        className="flex items-center gap-3 rounded-xl border border-hairline bg-canvas-parchment px-4 py-3"
                      >
                        <Link
                          href={`/problems/${problem.slug}`}
                          className="group min-w-0 flex-1 rounded-md no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                        >
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-mono text-xs text-ink-muted-48">
                              #{problem.number}
                            </span>
                            <span className="text-[15px] font-semibold leading-snug text-ink group-hover:text-primary">
                              {problem.title}
                            </span>
                            <span
                              className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${difficultyStyles(problem.difficulty)}`}
                            >
                              {problem.difficulty}
                            </span>
                          </span>
                          {problem.tags.length > 0 ? (
                            <span className="mt-1.5 flex flex-wrap gap-1.5">
                              {problem.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded border border-hairline bg-surface-pearl px-2 py-0.5 text-xs text-ink-muted-80"
                                >
                                  {tag}
                                </span>
                              ))}
                            </span>
                          ) : null}
                        </Link>
                        <button
                          type="button"
                          onClick={() => onRemove(problem.slug)}
                          disabled={removing === problem.slug}
                          aria-label={`Remove ${problem.title} from your saved problems`}
                          className="shrink-0 rounded px-1 py-1 text-xs font-medium text-ink-muted-80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {removing === problem.slug ? 'Removing…' : 'Remove'}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
