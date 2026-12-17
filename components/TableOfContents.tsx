'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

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
  const isClickScrolling = useRef(false);

  // Set up IntersectionObserver to detect which section is in view
  useEffect(() => {
    // Clean up previous observer
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        // During a click-scroll, skip observer updates to avoid flickering
        if (isClickScrolling.current) return;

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

  // Handle click-to-scroll with smooth scrolling
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
      e.preventDefault();

      const element = document.getElementById(id);
      if (!element) return;

      // Set active immediately on click
      setActiveId(id);
      isClickScrolling.current = true;

      element.scrollIntoView({ behavior: 'smooth' });

      // Re-enable observer updates after scroll completes
      const timeout = setTimeout(() => {
        isClickScrolling.current = false;
      }, 800);

      return () => clearTimeout(timeout);
    },
    []
  );

  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Table of contents"
      className="lg:block"
    >
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
        On this page
      </h2>
      <ul className="space-y-1 border-l border-hairline">
        {items.map((item) => {
          const isActive = activeId === item.id;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={(e) => handleClick(e, item.id)}
                className={`block border-l-2 py-1.5 pl-4 pr-2 text-[13px] leading-snug transition-colors duration-200 rounded-r focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  isActive
                    ? 'border-primary font-medium text-primary'
                    : 'border-transparent text-ink-muted-80 hover:border-primary/50 hover:text-ink'
                }`}
                aria-current={isActive ? 'location' : undefined}
              >
                {item.title}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
