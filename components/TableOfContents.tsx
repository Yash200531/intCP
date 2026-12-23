'use client';

import { useEffect, useRef, useState } from 'react';
import LineSidebar from '@/components/reactbits/LineSidebar';

interface TOCItem {
  id: string;
  title: string;
}

interface TableOfContentsProps {
  items: TOCItem[];
}

/**
 * TableOfContents — Client Component with scroll spy
 * Renders a sticky sidebar listing section headings from problem data.
 * Uses IntersectionObserver to highlight the currently visible section
 * and supports click-to-scroll with smooth scrolling.
 */
export default function TableOfContents({ items }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '');
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Set up IntersectionObserver to detect which section is in view
  useEffect(() => {
    // Clean up previous observer
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        // Find the topmost intersecting entry
        const visibleEntries = entries.filter((entry) => entry.isIntersecting);
        if (visibleEntries.length > 0) {
          // Pick the entry closest to the top of the viewport
          const topEntry = visibleEntries.reduce((closest, entry) => {
            return entry.boundingClientRect.top < closest.boundingClientRect.top
              ? entry
              : closest;
          });
          setActiveId(topEntry.target.id);
        }
      },
      {
        // Observe within a margin that accounts for the nav height
        rootMargin: '-80px 0px -60% 0px',
        threshold: 0,
      }
    );

    observerRef.current = observer;

    // Observe each section element by id
    items.forEach((item) => {
      const element = document.getElementById(item.id);
      if (element) {
        observer.observe(element);
      }
    });

    return () => {
      observer.disconnect();
    };
  }, [items]);

  if (items.length === 0) return null;

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId)
  );

  return (
    <div>
      <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
        On this page
      </h2>
      <LineSidebar
        tocItems={items}
        activeIndex={activeIndex}
        accentColor="var(--primary)"
        textColor="var(--ink-muted-80)"
        markerColor="var(--hairline)"
        showIndex={false}
        showMarker
        markerLength={18}
        markerGap={8}
        tickScale={0.45}
        itemGap={6}
        fontSize={0.8125}
        maxShift={4}
        proximityRadius={72}
        smoothing={90}
      />
    </div>
  );
}
