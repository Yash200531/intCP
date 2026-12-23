'use client';

/**
 * CollectionFolderCard — intCP's Collections-page use of the adapted
 * React Bits Folder (components/reactbits/Folder.tsx).
 *
 * The folder is a preview layer only: the collection name, description,
 * walkthrough count and a real "Open collection" anchor link all stay
 * visible outside it, and the section below keeps the full problem list.
 * Opening a folder fans its first walkthroughs out as papers; activating
 * a paper navigates to that walkthrough.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import Folder, { type FolderEntry } from '@/components/reactbits/Folder';

export interface CollectionFolderPaper {
  title: string;
  /** e.g. "#1 · Easy" — derived from the real problem data. */
  meta: string;
  href: string;
}

interface CollectionFolderCardProps {
  collectionId: string;
  name: string;
  description: string;
  difficultySummary: string;
  count: number;
  href: string;
  papers: CollectionFolderPaper[];
  colorIndex: number;
}

/** Terracotta-family shades matching app/globals.css (--primary #c2410c). */
const FOLDER_COLORS = [
  '#c2410c',
  '#e2703a',
  '#9a3412',
  '#c85a2e',
  '#a84b1b',
  '#d07a45',
  '#8f3a16',
  '#b45309',
  '#c05f2e',
] as const;

const FOLDER_SCALE = 0.92;

/**
 * Vertical space the fanned "stack" papers need above the folder box when
 * open, mirroring placeFlap() in Folder.tsx (flap geometry at FOLDER_SCALE):
 * the highest paper's top edge sits this far above the folder's top, plus a
 * small safety margin.
 */
function openTopReserve(count: number): number {
  const scale = FOLDER_SCALE;
  const h = 176 * scale;
  const tabH = 20 * scale;
  const docH = 224 * 0.54 * 1.22 * scale;
  const strip =
    count > 1 ? Math.min(38 * scale, (h * 0.85) / (count - 1)) : 0;
  const overflow = (count - 1) * strip + docH * 0.51 - (tabH + h * 0.1);
  return Math.max(0, overflow) + 12 * scale;
}

const PAPER_TITLE_STYLE: CSSProperties = {
  color: 'var(--folder-paper-text)',
  fontSize: 'calc(10px * var(--folder-scale))',
  lineHeight: 1.15,
  letterSpacing: '-0.01em',
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
};

const PAPER_META_STYLE: CSSProperties = {
  color: 'var(--folder-paper-ink-strong)',
  fontSize: 'calc(8.5px * var(--folder-scale))',
  lineHeight: 1.3,
  marginTop: 'calc(3px * var(--folder-scale))',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
};

function PaperContent({
  title,
  meta,
  featured = false,
}: CollectionFolderPaper & { featured?: boolean }) {
  return (
        <div
      className="box-border flex h-full flex-col"
      style={{
        padding:
          'calc(7px * var(--folder-scale)) calc(11px * var(--folder-scale))',
      }}
    >
      <span
        style={{
          ...PAPER_TITLE_STYLE,
          WebkitLineClamp: featured ? 2 : 1,
        }}
      >
        {title}
      </span>
      {featured ? <span style={PAPER_META_STYLE}>{meta}</span> : null}
    </div>
  );
}

export default function CollectionFolderCard({
  collectionId,
  name,
  description,
  difficultySummary,
  count,
  href,
  papers,
  colorIndex,
}: CollectionFolderCardProps) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const [open, setOpen] = useState(false);
  // Keep the open-state headroom through the close animation so the papers
  // settle back into the folder instead of clipping through the card top.
  const [showReserve, setShowReserve] = useState(false);

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleOpenChange = useCallback((next: boolean) => {
    setOpen(next);
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (next) {
      setShowReserve(true);
      return;
    }
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (reduce) {
      setShowReserve(false);
    } else {
      closeTimerRef.current = setTimeout(() => setShowReserve(false), 480);
    }
  }, []);

  useEffect(
    () => () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    },
    []
  );

  const items = useMemo<FolderEntry[]>(
    () =>
      papers.map((paper, index) => ({
        title: paper.title,
        description: paper.meta,
        // Only the fully-visible top paper carries the meta line; the fanned
        // strips below show one clean title line each.
        content: <PaperContent {...paper} featured={index === 0} />,
      })),
    [papers]
  );

  const reserve = openTopReserve(papers.length);
  const color =
    FOLDER_COLORS[
      ((colorIndex % FOLDER_COLORS.length) + FOLDER_COLORS.length) %
        FOLDER_COLORS.length
    ];

  return (
    <article className="docs-card docs-card-link group/card flex h-full flex-col p-5">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-mono text-ink-muted-48">
          {'// collection'}
        </span>
        <span className="text-xs font-medium text-primary">
          {count} {count === 1 ? 'walkthrough' : 'walkthroughs'}
        </span>
      </div>

      <div
        data-collection-folder={collectionId}
        data-folder-open={open ? '' : undefined}
        className="flex justify-center"
        style={{
          paddingTop: showReserve ? reserve : 0,
          transition: 'padding-top 320ms ease',
        }}
      >
        <Folder
          items={items}
          label={name}
          mode="flap"
          variant="solid"
          layout="stack"
          size={FOLDER_SCALE}
          color={color}
          paperColor={isDark ? '#ead9c3' : '#fffaf3'}
          theme={isDark ? 'dark' : 'light'}
          open={open}
          onOpenChange={handleOpenChange}
          openOn="click"
          draggable={false}
          zoomOnClick={false}
          peek={false}
          intro={false}
          tilt={0}
          bounce={0.08}
          speed={1}
          closeOnOutsideClick={true}
          onItemClick={(_item, index) => {
            const target = papers[index];
            if (target) router.push(target.href);
          }}
        />
      </div>

      <h2 className="mt-4 text-base font-semibold leading-snug text-ink">
        {name}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted-80">
        {description}
      </p>
      <p className="mt-2 text-xs font-medium text-ink-muted-48">
        {difficultySummary}
      </p>
      <a
        href={href}
        className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-primary no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        Open collection
        <span
          aria-hidden="true"
          className="inline-block transition-transform group-hover/card:translate-y-0.5"
        >
          ↓
        </span>
      </a>
    </article>
  );
}
