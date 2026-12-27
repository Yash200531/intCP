'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import type { ProblemData } from '@/lib/problems';
import { COLLECTION_MANIM_PREVIEWS } from '@/lib/collectionManim';
import { getManimByProblemSlug } from '@/lib/manim';
import ManimHoverPreview from '@/components/manim/ManimHoverPreview';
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
 * Saved problems as expanding collection panels in Yours.
 *
 * The panels are derived automatically from each saved problem's own
 * collection/tags: saving a walkthrough files it under every collection
 * its tags belong to, with no manual collection choice. Panels start
 * collapsed. Hover/focus/tap/click expands one panel. Its background
 * is that collection's posted Manim scene drawn live in the browser
 * (no video/image media): resting on the scene's cover frame, playing
 * once from the start while the panel is hovered/focused/tapped, then
 * stopping on its final frame; leaving the panel resets it to the
 * cover frame, and only the active panel ever animates. Expanding
 * also reveals that collection's saved problems with their existing
 * links and remove control. A problem in
 * several collections appears under each of them; removing it anywhere
 * removes it everywhere because every group derives from one saved list.
 */
export default function SavedProblemsAccordion({ groups, removing, onRemove }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  // Which panel's Manim preview is playing. Kept separate from
  // activeId: leaving a panel stops/resets playback without
  // collapsing the expanded panel (existing accordion behaviour).
  const [playId, setPlayId] = useState<string | null>(null);
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  function toggle(id: string) {
    const next = activeId === id ? null : id;
    setActiveId(next);
    setPlayId(next);
  }

  return (
    <div className={styles.gallery} aria-label="Saved problems by collection">
      {groups.map((group) => {
        const active = activeId === group.id;
        const preview = COLLECTION_MANIM_PREVIEWS[group.id];
        const previewScene = preview ? getManimByProblemSlug(preview.slug) : undefined;
        const playing = playId === group.id && active;
        const panelId = `${baseId}-panel-${group.id}`;
        const buttonId = `${baseId}-button-${group.id}`;
        const count = group.items.length;
        const savedLabel = `${count} saved problem${count === 1 ? '' : 's'}`;

        return (
          <section
            key={group.id}
            data-saved-collection-panel={group.id}
            data-active={active ? 'true' : undefined}
            data-manim-slug={previewScene?.problemSlug}
            data-manim-playing={playing ? 'true' : undefined}
            aria-label={`${group.name}, ${savedLabel}`}
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch') {
                setActiveId(group.id);
                setPlayId(group.id);
              }
            }}
            onPointerLeave={() => {
              setPlayId((current) => (current === group.id ? null : current));
            }}
            className={`${styles.panel} ${active ? styles.panelActive : ''}`}
          >
            {preview && previewScene ? (
              <div aria-hidden="true" className={styles.manimWrap}>
                <div className={styles.manimCover}>
                  <ManimHoverPreview
                    slug={preview.slug}
                    posterTime={preview.posterTime}
                    durationSeconds={previewScene.durationSeconds}
                    playing={playing}
                  />
                </div>
              </div>
            ) : (
              <span aria-hidden="true" className={styles.noCoverArt} />
            )}
            <span aria-hidden="true" className={styles.shade} />

            <h3 className={styles.heading}>
              <button
                type="button"
                id={buttonId}
                aria-expanded={active}
                aria-controls={panelId}
                aria-label={`${group.name}, ${savedLabel}. ${active ? 'Hide' : 'Show'} your saved problems in this collection.`}
                onClick={() => toggle(group.id)}
                onFocus={() => {
                  setActiveId(group.id);
                  setPlayId(group.id);
                }}
                className={styles.toggle}
              >
                {active ? (
                  <span className={styles.openHead}>
                    <span className={styles.collectionName}>{group.name}</span>
                    <span className={styles.countPill}>{count} saved</span>
                    <span aria-hidden="true" className={styles.chevron}>⌃</span>
                  </span>
                ) : (
                  <span aria-hidden="true" className={styles.collapsedLabel}>
                    {group.name}
                  </span>
                )}
              </button>
            </h3>

            {active ? (
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                className={styles.panelBody}
              >
                {group.description ? (
                  <p className={styles.description}>{group.description}</p>
                ) : null}
                {previewScene ? (
                  <p className={styles.caption}>
                    Manim preview: {previewScene.title} — plays once
                    while you hover this collection.
                  </p>
                ) : null}
                <ul className={styles.list}>
                  {group.items.map(({ problem }) => (
                    <li key={problem.slug} className={styles.row}>
                      <Link
                        href={`/problems/${problem.slug}`}
                        className={styles.rowLink}
                      >
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-mono text-xs text-ink-muted-48">
                            #{problem.number}
                          </span>
                          <span className={`${styles.rowTitle} text-[15px] font-semibold leading-snug text-ink`}>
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
                        className={styles.removeButton}
                      >
                        {removing === problem.slug ? 'Removing…' : 'Remove'}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
