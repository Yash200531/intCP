'use client';

import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * BranchedMenu — adapted for intCP from React Bits (reactbits.dev).
 *
 * Source: https://github.com/DavidHDev/react-bits
 *   src/ts-default/Micro/BranchedMenu/BranchedMenu.tsx (+ .css)
 * License: MIT + Commons Clause (see the React Bits LICENSE).
 * Copyright (c) David Haz. Free to use in this site/product; the component
 * itself may not be sold, sublicensed, or redistributed on its own.
 *
 * intCP adaptations (owned source, no new dependencies):
 * - Icons are plain ReactNodes (lucide-react, already shipped) instead of
 *   @hugeicons/react + @hugeicons/core-free-icons. Callers pass ready
 *   elements; the fold chevron is lucide ChevronDown.
 * - Optional controlled props: openSections (section indices currently
 *   open) and activeValue (currently selected child value). When given,
 *   they win over internal state; onToggle/onSelect still fire so the
 *   parent stays the source of truth. onSelect also receives the section
 *   index as a third argument (upstream signature kept otherwise).
 * - Child extras for real lists: meta (muted same-line suffix), trailing
 *   (a sibling control rendered beside the row button, never nested in
 *   it), and per-section icon/count/footer/empty nodes.
 * - Long sections scroll inside the fold (maxVisibleRows, default 7)
 *   instead of stretching the rail; the SVG trunk/branches scroll with
 *   the rows, anchored to the same geometry.
 * - color/accentColor/lineColor are inlined ONLY when a caller passes
 *   them. Upstream's near-white defaults (#f5f5f5) must never be
 *   inlined: inline custom properties beat the sheet, so light-mode
 *   labels rendered white-on-cream and vanished (31 Dec bug).
 * - Styles live with the Yours scoped sheet (app/yours1/yours1.css,
 *   .bm- classes under .a1-root) instead of a CSS import, so the menu
 *   takes intCP ink/accent/line tokens per theme. lineColor stays a
 *   solid colour so branch joints never darken in either mode.
 * - prefers-reduced-motion (upstream rules kept): no fold/draw motion;
 *   the accent reach and marker simply settle on the active row.
 */

export interface BranchedMenuChild {
  value: string;
  label: string;
  icon?: ReactNode;
  /** Muted suffix on the same line (e.g. "#1234 · Easy"). */
  meta?: ReactNode;
  /** Sibling control beside the row (e.g. a remove button). */
  trailing?: ReactNode;
}

export interface BranchedMenuItem {
  label: string;
  value?: string;
  icon?: ReactNode;
  count?: ReactNode;
  children?: BranchedMenuChild[];
  /** Rendered under the rows while the section is open. */
  footer?: ReactNode;
  /** Rendered in place of rows when children is empty. */
  empty?: ReactNode;
}

export interface BranchedMenuProps {
  items?: BranchedMenuItem[];
  /** Uncontrolled first-open section(s); -1 for none. Ignored when openSections is set. */
  defaultOpen?: number | number[];
  defaultActive?: string;
  /** Controlled open section indices; when set, onToggle only reports. */
  openSections?: number[];
  /** Controlled active child value; when set, onSelect only reports. */
  activeValue?: string;
  onSelect?: (value: string, item: BranchedMenuChild | BranchedMenuItem, sectionIndex: number) => void;
  onToggle?: (index: number, open: boolean) => void;
  color?: string;
  accentColor?: string;
  lineColor?: string;
  width?: number;
  rowHeight?: number;
  indent?: number;
  trunk?: number;
  radius?: number;
  lineWidth?: number;
  fontSize?: number;
  drawDuration?: number;
  foldDuration?: number;
  /** Rows visible before a long section scrolls inside its fold. */
  maxVisibleRows?: number;
  className?: string;
}

const DEFAULT_ITEMS: BranchedMenuItem[] = [
  { label: 'Section one', children: [{ value: 'one-a', label: 'First item' }, { value: 'one-b', label: 'Second item' }] },
  { label: 'Section two', children: [{ value: 'two-a', label: 'First item' }, { value: 'two-b', label: 'Second item' }] },
];
const PAD = 6;
const MARK = 16;

const toSet = (open: number | number[]) => new Set(Array.isArray(open) ? open : open >= 0 ? [open] : []);

export default function BranchedMenu({
  items = DEFAULT_ITEMS,
  defaultOpen = 0,
  defaultActive = '',
  openSections,
  activeValue,
  onSelect,
  onToggle,
  color,
  accentColor,
  lineColor,
  width = 240,
  rowHeight = 36,
  indent = 40,
  trunk = 14,
  radius = 10,
  lineWidth = 1.5,
  fontSize = 14,
  drawDuration = 400,
  foldDuration = 300,
  maxVisibleRows = 7,
  className = '',
}: BranchedMenuProps) {
  const [internalOpen, setInternalOpen] = useState<Set<number>>(() => toSet(defaultOpen));
  const [internalActive, setInternalActive] = useState(() => {
    if (defaultActive) return defaultActive;
    const first = items.find((it, i) => it.children && toSet(defaultOpen).has(i));
    return first?.children?.[0]?.value ?? '';
  });
  const navRef = useRef<HTMLElement>(null);
  const heads = useRef<(HTMLButtonElement | null)[]>([]);
  const markerRef = useRef<HTMLSpanElement>(null);
  const open = openSections !== undefined ? new Set(openSections) : internalOpen;
  const active = activeValue !== undefined ? activeValue : internalActive;
  const activeSection = items.findIndex((it) => it.children?.some((kid) => kid.value === active));
  const markerShown = activeSection >= 0 && open.has(activeSection);

  useLayoutEffect(() => {
    const place = (glide: boolean) => {
      const m = markerRef.current;
      const el = heads.current[activeSection];
      if (!m) return;
      const on = markerShown && el;
      if (!glide) m.style.transition = 'none';
      if (on) m.style.top = `${el.offsetTop + (el.offsetHeight - MARK) / 2}px`;
      m.toggleAttribute('data-on', Boolean(on));
      if (!glide) {
        void m.offsetHeight;
        m.style.transition = '';
      }
    };
    place(true);
    let first = true;
    const ro = new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      place(false);
    });
    if (navRef.current) ro.observe(navRef.current);
    return () => ro.disconnect();
    // items identity changes each render in list parents; the observer
    // above re-places the marker whenever the nav actually resizes.
  }, [activeSection, markerShown, fontSize, rowHeight]);

  const select = (value: string, item: BranchedMenuChild | BranchedMenuItem, sectionIndex: number) => {
    if (activeValue === undefined) setInternalActive(value);
    onSelect?.(value, item, sectionIndex);
  };
  const toggle = (i: number) => {
    const isOpen = !open.has(i);
    if (openSections === undefined) {
      const next = new Set(internalOpen);
      if (isOpen) next.add(i);
      else next.delete(i);
      setInternalOpen(next);
    }
    onToggle?.(i, isOpen);
  };

  const r = Math.max(0, Math.min(radius, rowHeight / 2 - 2, indent - trunk - 8));
  const endX = Math.max(trunk, indent - 8);
  const rowY = (k: number) => PAD + k * rowHeight + rowHeight / 2;
  const branch = (k: number) => `M ${trunk} ${rowY(k) - r} A ${r} ${r} 0 0 0 ${trunk + r} ${rowY(k)} H ${endX}`;
  const reach = (k: number) => `M ${trunk} 0 V ${rowY(k) - r} A ${r} ${r} 0 0 0 ${trunk + r} ${rowY(k)} H ${endX}`;
  const length = (k: number) => rowY(k) - r + (Math.PI * r) / 2 + (endX - trunk - r);
  const scrollMaxH = PAD * 2 + Math.max(1, maxVisibleRows) * rowHeight;

  return (
    <nav
      ref={navRef}
      aria-label="Sections"
      className={`bm${className ? ` ${className}` : ''}`}
      style={
        {
          '--bm-w': `${width}px`,
          ...(color ? { '--bm-ink': color } : {}),
          ...(accentColor ? { '--bm-accent': accentColor } : {}),
          ...(lineColor ? { '--bm-line': lineColor } : {}),
          '--bm-font': `${fontSize}px`,
          '--bm-row': `${rowHeight}px`,
          '--bm-indent': `${indent}px`,
          '--bm-line-w': lineWidth,
          '--bm-draw': `${drawDuration}ms`,
          '--bm-fold': `${foldDuration}ms`,
        } as CSSProperties
      }
    >
      <span ref={markerRef} className="bm__marker" aria-hidden="true" />
      {items.map((item, i) => {
        const isSection = Array.isArray(item.children);
        const kids = item.children ?? [];
        const isOpen = isSection ? open.has(i) : false;
        const leafValue = item.value ?? item.label;
        const leafActive = !isSection && leafValue === active;
        const bodyH = PAD * 2 + kids.length * rowHeight;
        return (
          <div key={`${item.value ?? item.label}-${i}`} className="bm__section" data-open={isOpen ? '' : undefined}>
            <button
              ref={(el) => {
                heads.current[i] = el;
              }}
              type="button"
              className="bm__head"
              aria-expanded={isSection ? isOpen : undefined}
              aria-current={leafActive ? 'true' : undefined}
              data-active={leafActive ? '' : undefined}
              onClick={() => (isSection ? toggle(i) : select(leafValue, item, i))}
            >
              {item.icon ? (
                <span className="bm__head-icon" aria-hidden="true">{item.icon}</span>
              ) : null}
              <span className="bm__head-label">{item.label}</span>
              {item.count !== undefined ? <span className="bm__count">{item.count}</span> : null}
              {isSection ? (
                <span className="bm__chevron" aria-hidden="true">
                  <ChevronDown size={16} strokeWidth={2} />
                </span>
              ) : null}
            </button>
            {isSection ? (
              <div className="bm__body">
                <div className="bm__fold">
                  {kids.length > 0 ? (
                    <div className="bm__scroll" style={{ maxHeight: scrollMaxH }}>
                      <div aria-hidden={!isOpen} className="bm__tree" style={{ height: bodyH }}>
                        <svg className="bm__lines" width={indent} height={bodyH} aria-hidden="true">
                          <path className="bm__base" d={`M ${trunk} 0 V ${rowY(kids.length - 1) - r}`} />
                          {kids.map((kid, k) => (
                            <path key={kid.value} className="bm__base" d={branch(k)} />
                          ))}
                          {kids.map((kid, k) => (
                            <path
                              key={kid.value}
                              className="bm__reach"
                              d={reach(k)}
                              style={{
                                strokeDasharray: length(k),
                                strokeDashoffset: kid.value === active ? 0 : length(k),
                              }}
                            />
                          ))}
                        </svg>
                        {kids.map((kid) =>
                          kid.trailing ? (
                            <div key={kid.value} className="bm__row">
                              <button
                                type="button"
                                className="bm__item"
                                aria-current={kid.value === active ? 'true' : undefined}
                                data-active={kid.value === active ? '' : undefined}
                                tabIndex={isOpen ? 0 : -1}
                                title={kid.label}
                              onClick={() => select(kid.value, kid, i)}
                              >
                                {kid.icon ? (
                                  <span className="bm__icon" aria-hidden="true">{kid.icon}</span>
                                ) : null}
                                <span className="bm__label">
                                  <span className="bm__label-text">{kid.label}</span>
                                  {kid.meta ? <span className="bm__meta">{kid.meta}</span> : null}
                                </span>
                              </button>
                              {kid.trailing}
                            </div>
                          ) : (
                            <button
                              key={kid.value}
                              type="button"
                              className="bm__item"
                              aria-current={kid.value === active ? 'true' : undefined}
                              data-active={kid.value === active ? '' : undefined}
                              tabIndex={isOpen ? 0 : -1}
                              title={kid.label}
                              onClick={() => select(kid.value, kid, i)}
                            >
                              {kid.icon ? (
                                <span className="bm__icon" aria-hidden="true">{kid.icon}</span>
                              ) : null}
                              <span className="bm__label">
                                <span className="bm__label-text">{kid.label}</span>
                                {kid.meta ? <span className="bm__meta">{kid.meta}</span> : null}
                              </span>
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  ) : item.empty ? (
                    <div className="bm__empty">{item.empty}</div>
                  ) : null}
                  {item.footer ? <div className="bm__footer">{item.footer}</div> : null}
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}
