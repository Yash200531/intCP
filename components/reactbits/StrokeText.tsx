'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import styles from './StrokeText.module.css';

/**
 * StrokeText — own-code take on the "outlined letterforms draw
 * themselves on, then flood with fill" effect, blended into the
 * intCP theme rather than copying the reference page's look:
 *
 * - Type: intCP's own display font (--font-display) at weight 800,
 *   tight -0.02em tracking, sized by clamp() so it fits containers.
 * - Colour: the drawing outline is intCP terracotta (--primary);
 *   the fill that floods in afterwards is the surrounding ink,
 *   with the "CP" brand segment staying terracotta — so the settled
 *   heading reads exactly like intCP wordmarks elsewhere, in both
 *   light and dark via the existing design tokens.
 * - Motion (reference feel, own implementation): each glyph's
 *   outline draws on over ~1.4s with a 0.05s stagger (ease-out),
 *   then its fill floods in shortly after its outline lands.
 *   Glyphs are measured SVG <text> so the heading stays real,
 *   selectable text; the h1 carries the accessible name.
 * - Reduced motion / no JS: no drawing at all — the plain filled
 *   heading renders immediately, exactly as without the effect.
 * - Accessibility: the visual SVG layers are decorative
 *   (aria-hidden, user-select none); one sr-only plain-text copy
 *   carries the heading name, so assistive tech and text
 *   selection never read the doubled glyph layers.
 */

export interface StrokeTextSegment {
  text: string;
  /** 'brand' fills with --primary; default fills with --ink. */
  tone?: 'ink' | 'brand';
}

interface StrokeTextProps {
  segments: StrokeTextSegment[];
  className?: string;
}

interface Glyph {
  char: string;
  tone: 'ink' | 'brand';
  x: number;
  width: number;
  /** Estimated outline length for the draw-on dash. */
  dash: number;
  index: number;
}

const FONT_SIZE = 100;
const FONT_WEIGHT = 800;
const LETTER_SPACING = -2; // -0.02em at the 100-unit measure size
const DRAW_DURATION = 1.4;
const STAGGER = 0.05;
const FILL_DELAY = 0.2;
const FILL_DURATION = 0.45;
/** Rough advance used only for the server/no-JS first paint; the
 *  layout effect re-measures with the real font before paint. */
const ESTIMATED_ADVANCE = 60;

function estimateGlyphs(segments: StrokeTextSegment[]): Glyph[] {
  const glyphs: Glyph[] = [];
  let x = 0;
  let index = 0;
  for (const segment of segments) {
    for (const char of segment.text) {
      const width = char === ' ' ? 32 : ESTIMATED_ADVANCE;
      if (char.trim()) {
        glyphs.push({
          char,
          tone: segment.tone ?? 'ink',
          x,
          width,
          dash: 380,
          index,
        });
        index += 1;
      }
      x += width + LETTER_SPACING;
    }
  }
  return glyphs;
}

export default function StrokeText({ segments, className = '' }: StrokeTextProps) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const glyphRefs = useRef<Array<SVGTextElement | null>>([]);
  const [glyphs, setGlyphs] = useState<Glyph[]>(() => estimateGlyphs(segments));
  const [viewBox, setViewBox] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);

  const totalWidth = useMemo(
    () => glyphs.reduce((max, g) => Math.max(max, g.x + g.width), 0),
    [glyphs],
  );

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const family = getComputedStyle(wrap).fontFamily || 'sans-serif';
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.font = `${FONT_WEIGHT} ${FONT_SIZE}px ${family}`;

    let x = 0;
    let index = 0;
    const measured: Glyph[] = [];
    for (const segment of segments) {
      for (const char of segment.text) {
        const width = ctx.measureText(char).width;
        if (char.trim()) {
          measured.push({
            char,
            tone: segment.tone ?? 'ink',
            x,
            width,
            dash: 380,
            index,
          });
          index += 1;
        }
        x += width + LETTER_SPACING;
      }
    }

    // Apply measured glyphs, then arm the draw-on next frame: set
    // each glyph's dash length from its real outline box, then let
    // the CSS animation run. Perimeters are estimated from the
    // glyph box — a usable stand-in for true path length.
    requestAnimationFrame(() => {
      setGlyphs(measured);
      requestAnimationFrame(() => {
        let minX = Infinity;
        glyphRefs.current.forEach((el, i) => {
          if (!el) return;
          try {
            const box = el.getBBox();
            measured[i].dash = Math.max(
              90,
              Math.round(2.35 * (box.width + box.height)),
            );
            minX = Math.min(minX, box.x);
          } catch {
            // getBBox can throw for a detached/hidden node; keep the
            // estimate and the default viewBox in that case.
          }
        });
        if (Number.isFinite(minX)) {
          const padX = 4;
          const measuredWidth = measured.reduce(
            (max, g) => Math.max(max, g.x + g.width),
            0,
          );
          // Baseline sits at y=82 in a 100-unit em; -4..112 covers caps,
          // the 'g' descender in "Walkthroughs" and stroke overhang.
          setViewBox(`${-padX} -4 ${measuredWidth + padX * 2} 116`);
        }
        setGlyphs([...measured]);
        setArmed(true);
      });
    });
    // segments is a stable literal from the page; measure once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const plainText = useMemo(
    () => segments.map((segment) => segment.text).join(''),
    [segments],
  );

  const style = {
    '--stroke-draw': `${DRAW_DURATION}s`,
    '--stroke-stagger': `${STAGGER}s`,
    '--stroke-fill-delay': `${FILL_DELAY}s`,
    '--stroke-fill': `${FILL_DURATION}s`,
  } as React.CSSProperties;

  return (
    <span ref={wrapRef} className={`${styles.strokeText} ${armed ? styles.isArmed : ''} ${className}`} style={style}>
      <span className="sr-only">{plainText}</span>
      <svg
        className={styles.strokeTextSvg}
        viewBox={viewBox ?? `0 0 ${Math.max(totalWidth, 1)} 118`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        focusable="false"
      >
        {/* Fill layer: floods in per glyph after its outline lands. */}
        <g className={styles.strokeTextFillLayer} aria-hidden="true">
          {glyphs.map((glyph) => (
            <text
              key={`fill-${glyph.index}`}
              className={`${styles.strokeTextFill} ${glyph.tone === 'brand' ? styles.toneBrand : ''}`}
              x={glyph.x}
              y={82}
              fontSize={FONT_SIZE}
              fontWeight={FONT_WEIGHT}
              style={{ animationDelay: `${glyph.index * STAGGER + DRAW_DURATION + FILL_DELAY}s` }}
              textAnchor="start"
            >
              {glyph.char}
            </text>
          ))}
        </g>
        {/* Outline layer: draws on glyph by glyph. */}
        <g className={styles.strokeTextStrokeLayer} aria-hidden="true">
          {glyphs.map((glyph, i) => (
            <text
              key={`stroke-${glyph.index}`}
              ref={(el) => {
                glyphRefs.current[i] = el;
              }}
              className={styles.strokeTextGlyph}
              x={glyph.x}
              y={82}
              fontSize={FONT_SIZE}
              fontWeight={FONT_WEIGHT}
              strokeDasharray={glyph.dash}
              strokeDashoffset={glyph.dash}
              style={{ animationDelay: `${glyph.index * STAGGER}s` }}
              textAnchor="start"
            >
              {glyph.char}
            </text>
          ))}
        </g>
      </svg>
    </span>
  );
}
