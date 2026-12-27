'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import type { CollectionCover } from '@/lib/collection-covers';
import styles from './CollectionAccordionGallery.module.css';

export interface CollectionGalleryItem {
  id: string;
  name: string;
  problemCount: number;
  cover: CollectionCover;
}

interface Props {
  items: CollectionGalleryItem[];
}

/**
 * Accordion-gallery panels for the collection names on /collections.
 *
 * Interaction modelled on the React Bits AccordionGallery, reimplemented
 * here in intCP's theme and own code: panels expand on hover, keyboard
 * focus, or first tap, revealing a code-related cover image, its caption
 * and a route into that collection's page. Opening a collection shows
 * the signed-in user's saved problems belonging to it.
 *
 * Touch needs two steps by design: the first tap on a collapsed panel
 * expands it (so the destination is visible before committing), and a
 * tap on the already-expanded panel follows the link.
 */
export default function CollectionAccordionGallery({ items }: Props) {
  const [activeId, setActiveId] = useState(items[0]?.id);

  function handleClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (activeId !== id && window.matchMedia('(pointer: coarse)').matches) {
      event.preventDefault();
      setActiveId(id);
    }
  }

  return (
    <div className={styles.gallery} aria-label="Collection previews">
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <Link
            key={item.id}
            href={`/collections/${item.id}/saved`}
            data-collection-panel={item.id}
            data-active={active ? 'true' : undefined}
            aria-label={`${item.name}: ${item.problemCount} walkthroughs. View your saved problems in this collection.`}
            onMouseEnter={() => setActiveId(item.id)}
            onFocus={() => setActiveId(item.id)}
            onClick={(event) => handleClick(event, item.id)}
            className={`${styles.panel} ${active ? styles.panelActive : ''}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.cover.src}
              alt={item.cover.alt}
              width={1200}
              height={800}
              loading="lazy"
              className={styles.image}
            />
            <span aria-hidden="true" className={styles.shade} />
            <span aria-hidden="true" className={styles.collapsedLabel}>
              {item.name}
            </span>
            <span className={styles.caption}>
              <span className={styles.eyebrow}>
                {item.name} · {item.problemCount}{' '}
                {item.problemCount === 1 ? 'walkthrough' : 'walkthroughs'}
              </span>
              <span className={styles.captionTitle}>{item.name}</span>
              <span className={styles.captionText}>{item.cover.caption}</span>
              <span className={styles.openHint}>
                Your saved problems <span aria-hidden="true">→</span>
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
