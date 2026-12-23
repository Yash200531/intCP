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
 * TableOfContents — Client Component with scroll spy.
 *
 * Renders a sticky sidebar listing section headings from problem data.
 * The active section is computed from section positions on scroll (the
 * last section whose top has passed the activation line, with a
 * page-bottom rule for the final section). IntersectionObserver only
 * reports changed entries, and tall section wrappers spanning its root
 * band can leave an earlier section looking like the topmost visible
 * one after the reader has moved on — position computation stays
 * aligned for gradual, fast and click scrolling alike.
 * Supports click-to-scroll with smooth scrolling.
 *
 * Items whose section is not (yet) in the DOM are dropped from the
 * list: Further Reading mounts asynchronously and unmounts when it
 * has no results, so its entry follows the section itself.
 */
export default function TableOfContents({ items }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '');
  // Initial state = all items so SSR/hydration render identically;
  // the effect below then filters to sections actually in the DOM.
  const [presentItems, setPresentItems] = useState<TOCItem[]>(items);
  const presentTickingRef = useRef(false);

  // Keep the list in sync with sections that mount/unmount after load
  // (ExternalResources shows "Searching the web…" then real results or
  // nothing at all).
  useEffect(() => {
    let raf = 0;
    let lastSignature = '';

    const resolveItems = () => {
      presentTickingRef.current = false;
      const resolved = items.filter((item) => document.getElementById(item.id));
      const signature = resolved.map((item) => item.id).join('|');
      if (signature !== lastSignature) {
        lastSignature = signature;
        setPresentItems(resolved);
      }
    };

    const schedule = () => {
      if (presentTickingRef.current) return;
      presentTickingRef.current = true;
      raf = requestAnimationFrame(resolveItems);
    };

    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      presentTickingRef.current = false;
    };
  }, [items]);

  // Position-based scroll spy over the sections actually present.
  useEffect(() => {
    if (presentItems.length === 0) return;

    let raf = 0;
    let ticking = false;

    const update = () => {
      ticking = false;
      const line = Math.max(160, window.innerHeight * 0.2);
      let active = presentItems[0];
      for (const item of presentItems) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= line) {
          active = item;
        }
      }
      // A short final section may never cross the activation line.
      const doc = document.documentElement;
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 2) {
        active = presentItems[presentItems.length - 1];
      }
      setActiveId((prev) => (prev === active.id ? prev : active.id));
    };

    const onScrollOrResize = () => {
      if (ticking) return;
      ticking = true;
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);

    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      cancelAnimationFrame(raf);
    };
  }, [presentItems]);

  if (presentItems.length === 0) return null;

  const activeIndex = Math.max(
    0,
    presentItems.findIndex((item) => item.id === activeId)
  );

  return (
    <div>
      <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
        On this page
      </h2>
      <LineSidebar
        tocItems={presentItems}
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
