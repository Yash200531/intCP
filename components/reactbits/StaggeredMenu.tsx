'use client';

/**
 * StaggeredMenu — adapted for intCP from React Bits (reactbits.dev).
 *
 * Source: https://github.com/DavidHDev/react-bits
 *   src/ts-tailwind/Components/StaggeredMenu/StaggeredMenu.tsx
 * License: MIT + Commons Clause (see the React Bits LICENSE).
 * Copyright (c) David Haz. Free to use in this site/product; the component
 * itself may not be sold, sublicensed, or redistributed on its own.
 *
 * intCP adaptations (owned source, TS + Tailwind, gsap):
 * - The component's own header/logo wrapper is removed; only its toggle
 *   button renders in place, wired into intCP's existing site header.
 * - Open state is controlled by the parent (route changes close the panel).
 * - The panel is a fixed, right-anchored overlay at every breakpoint:
 *   a constrained panel on desktop (>=1024px), capped-width on tablet,
 *   and full-width on phones (see the scoped styles below).
 * - Site palette via CSS variables (underlay layers, accent, panel surface)
 *   instead of the default purple; toggle colour is theme-aware.
 * - Internal links use next/link and close the panel on tap; the active
 *   route is marked with aria-current.
 * - Keyboard/focus: Esc closes, focus moves into the panel on open and
 *   returns to the toggle on close, Tab is kept inside toggle + panel,
 *   and the closed panel is inert so its links leave the tab order.
 * - Body scroll is locked while open; prefers-reduced-motion renders
 *   the panel without animation.
 */

import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';

export interface StaggeredMenuItem {
  label: string;
  ariaLabel: string;
  link?: string;
  current?: boolean;
  /** Action items (e.g. sign out) render as a button instead of a link. */
  onClick?: () => void;
  disabled?: boolean;
}

export interface StaggeredMenuSocialItem {
  label: string;
  link: string;
}

export interface StaggeredMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  position?: 'left' | 'right';
  colors?: string[];
  items?: StaggeredMenuItem[];
  socialItems?: StaggeredMenuSocialItem[];
  displaySocials?: boolean;
  displayItemNumbering?: boolean;
  className?: string;
  menuButtonColor?: string;
  openMenuButtonColor?: string;
  accentColor?: string;
  changeMenuColorOnOpen?: boolean;
  closeOnClickAway?: boolean;
  onMenuOpen?: () => void;
  onMenuClose?: () => void;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export const StaggeredMenu: React.FC<StaggeredMenuProps> = ({
  open,
  onOpenChange,
  position = 'right',
  colors = ['var(--primary-focus)', 'var(--primary)'],
  items = [],
  socialItems = [],
  displaySocials = true,
  displayItemNumbering = true,
  className,
  menuButtonColor = '#2c2620',
  openMenuButtonColor = '#c2410c',
  changeMenuColorOnOpen = true,
  accentColor = 'var(--primary)',
  closeOnClickAway = true,
  onMenuOpen,
  onMenuClose,
}: StaggeredMenuProps) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const preLayersRef = useRef<HTMLDivElement | null>(null);
  const preLayerElsRef = useRef<HTMLElement[]>([]);
  const plusHRef = useRef<HTMLSpanElement | null>(null);
  const plusVRef = useRef<HTMLSpanElement | null>(null);
  const iconRef = useRef<HTMLSpanElement | null>(null);
  const textInnerRef = useRef<HTMLSpanElement | null>(null);
  const openTlRef = useRef<gsap.core.Timeline | null>(null);
  const closeTweenRef = useRef<gsap.core.Tween | null>(null);
  const spinTweenRef = useRef<gsap.core.Timeline | null>(null);
  const textCycleAnimRef = useRef<gsap.core.Tween | null>(null);
  const colorTweenRef = useRef<gsap.core.Tween | null>(null);
  const itemEntranceTweenRef = useRef<gsap.core.Tween | null>(null);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevOpenRef = useRef(false);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const panelFocusable = useCallback(() => {
    const panel = panelRef.current;
    if (!panel) return [] as HTMLElement[];
    return Array.from(
      panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
    );
  }, []);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const panel = panelRef.current;
      const preContainer = preLayersRef.current;
      const plusH = plusHRef.current;
      const plusV = plusVRef.current;
      const icon = iconRef.current;
      const textInner = textInnerRef.current;
      if (!panel || !plusH || !plusV || !icon || !textInner) return;
      let preLayers: HTMLElement[] = [];
      if (preContainer) {
        preLayers = Array.from(preContainer.querySelectorAll('.sm-prelayer')) as HTMLElement[];
      }
      preLayerElsRef.current = preLayers;
      const offscreen = position === 'left' ? -100 : 100;
      gsap.set([panel, ...preLayers], { x: 0, xPercent: offscreen, opacity: 1 });
      if (preContainer) gsap.set(preContainer, { xPercent: 0, opacity: 1 });
      gsap.set(plusH, { transformOrigin: '50% 50%', rotate: 0 });
      gsap.set(plusV, { transformOrigin: '50% 50%', rotate: 90 });
      gsap.set(icon, { rotate: 0, transformOrigin: '50% 50%' });
      gsap.set(textInner, { yPercent: 0 });
    });
    return () => ctx.revert();
    // Init once per anchor side; the toggle colour has its own effect below.
  }, [position]);

  const resetPanelItems = useCallback(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const itemEls = Array.from(panel.querySelectorAll('.sm-panel-itemLabel')) as HTMLElement[];
    if (itemEls.length) gsap.set(itemEls, { yPercent: 140, rotate: 10 });
    const numberEls = Array.from(
      panel.querySelectorAll('.sm-panel-list[data-numbering] .sm-panel-item')
    ) as HTMLElement[];
    if (numberEls.length) gsap.set(numberEls, { ['--sm-num-opacity' as never]: 0 });
    const socialTitle = panel.querySelector('.sm-socials-title') as HTMLElement | null;
    if (socialTitle) gsap.set(socialTitle, { opacity: 0 });
    const socialLinks = Array.from(panel.querySelectorAll('.sm-socials-link')) as HTMLElement[];
    if (socialLinks.length) gsap.set(socialLinks, { y: 25, opacity: 0 });
  }, []);

  const buildOpenTimeline = useCallback(() => {
    const panel = panelRef.current;
    const layers = preLayerElsRef.current;
    if (!panel) return null;
    openTlRef.current?.kill();
    closeTweenRef.current?.kill();
    closeTweenRef.current = null;
    itemEntranceTweenRef.current?.kill();
    const itemEls = Array.from(panel.querySelectorAll('.sm-panel-itemLabel')) as HTMLElement[];
    const numberEls = Array.from(
      panel.querySelectorAll('.sm-panel-list[data-numbering] .sm-panel-item')
    ) as HTMLElement[];
    const socialTitle = panel.querySelector('.sm-socials-title') as HTMLElement | null;
    const socialLinks = Array.from(panel.querySelectorAll('.sm-socials-link')) as HTMLElement[];
    const offscreen = position === 'left' ? -100 : 100;
    if (itemEls.length) gsap.set(itemEls, { yPercent: 140, rotate: 10 });
    if (numberEls.length) gsap.set(numberEls, { ['--sm-num-opacity' as never]: 0 });
    if (socialTitle) gsap.set(socialTitle, { opacity: 0 });
    if (socialLinks.length) gsap.set(socialLinks, { y: 25, opacity: 0 });
    const tl = gsap.timeline({ paused: true });
    layers.forEach((el, i) => {
      tl.fromTo(el, { x: 0, xPercent: offscreen }, { x: 0, xPercent: 0, duration: 0.5, ease: 'power4.out' }, i * 0.07);
    });
    const lastTime = layers.length ? (layers.length - 1) * 0.07 : 0;
    const panelInsertTime = lastTime + (layers.length ? 0.08 : 0);
    const panelDuration = 0.65;
    tl.fromTo(panel, { x: 0, xPercent: offscreen }, { x: 0, xPercent: 0, duration: panelDuration, ease: 'power4.out' }, panelInsertTime);
    if (itemEls.length) {
      const itemsStart = panelInsertTime + panelDuration * 0.15;
      tl.to(itemEls, { yPercent: 0, rotate: 0, duration: 1, ease: 'power4.out', stagger: { each: 0.1, from: 'start' } }, itemsStart);
      if (numberEls.length) {
        tl.to(numberEls, { duration: 0.6, ease: 'power2.out', ['--sm-num-opacity' as never]: 1, stagger: { each: 0.08, from: 'start' } }, itemsStart + 0.1);
      }
    }
    if (socialTitle || socialLinks.length) {
      const socialsStart = panelInsertTime + panelDuration * 0.4;
      if (socialTitle) tl.to(socialTitle, { opacity: 1, duration: 0.5, ease: 'power2.out' }, socialsStart);
      if (socialLinks.length) {
        tl.to(socialLinks, { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out', stagger: { each: 0.08, from: 'start' }, onComplete: () => gsap.set(socialLinks, { clearProps: 'opacity' }) }, socialsStart + 0.04);
      }
    }
    openTlRef.current = tl;
    return tl;
  }, [position]);

  const playOpen = useCallback(() => {
    const panel = panelRef.current;
    const layers = preLayerElsRef.current;
    if (!panel) return;
    if (prefersReducedMotion()) {
      openTlRef.current?.kill();
      closeTweenRef.current?.kill();
      gsap.set([panel, ...layers], { x: 0, xPercent: 0, opacity: 1 });
      const itemEls = Array.from(panel.querySelectorAll('.sm-panel-itemLabel')) as HTMLElement[];
      if (itemEls.length) gsap.set(itemEls, { yPercent: 0, rotate: 0 });
      const numberEls = Array.from(panel.querySelectorAll('.sm-panel-list[data-numbering] .sm-panel-item')) as HTMLElement[];
      if (numberEls.length) gsap.set(numberEls, { ['--sm-num-opacity' as never]: 1 });
      const socialTitle = panel.querySelector('.sm-socials-title') as HTMLElement | null;
      if (socialTitle) gsap.set(socialTitle, { opacity: 1 });
      const socialLinks = Array.from(panel.querySelectorAll('.sm-socials-link')) as HTMLElement[];
      if (socialLinks.length) gsap.set(socialLinks, { y: 0, opacity: 1 });
      return;
    }
    const tl = buildOpenTimeline();
    if (tl) tl.play(0);
  }, [buildOpenTimeline]);

  const playClose = useCallback(() => {
    openTlRef.current?.kill();
    openTlRef.current = null;
    itemEntranceTweenRef.current?.kill();
    const panel = panelRef.current;
    const layers = preLayerElsRef.current;
    if (!panel) return;
    const offscreen = position === 'left' ? -100 : 100;
    if (prefersReducedMotion()) {
      gsap.set([panel, ...layers], { x: 0, xPercent: offscreen, opacity: 1 });
      resetPanelItems();
      return;
    }
    closeTweenRef.current?.kill();
    gsap.set([panel, ...layers], { x: 0 });
    closeTweenRef.current = gsap.to([...layers, panel], {
      xPercent: offscreen,
      duration: 0.32,
      ease: 'power3.in',
      overwrite: 'auto',
      onComplete: resetPanelItems,
    });
  }, [position, resetPanelItems]);

  const animateIcon = useCallback((opening: boolean) => {
    const icon = iconRef.current;
    const h = plusHRef.current;
    const v = plusVRef.current;
    if (!icon || !h || !v) return;
    spinTweenRef.current?.kill();
    if (prefersReducedMotion()) {
      gsap.set(h, { rotate: opening ? 45 : 0 });
      gsap.set(v, { rotate: opening ? -45 : 90 });
      gsap.set(icon, { rotate: 0, transformOrigin: '50% 50%' });
      return;
    }
    if (opening) {
      gsap.set(icon, { rotate: 0, transformOrigin: '50% 50%' });
      spinTweenRef.current = gsap.timeline({ defaults: { ease: 'power4.out' } })
        .to(h, { rotate: 45, duration: 0.5 }, 0)
        .to(v, { rotate: -45, duration: 0.5 }, 0);
    } else {
      spinTweenRef.current = gsap.timeline({ defaults: { ease: 'power3.inOut' } })
        .to(h, { rotate: 0, duration: 0.35 }, 0)
        .to(v, { rotate: 90, duration: 0.35 }, 0)
        .to(icon, { rotate: 0, duration: 0.001 }, 0);
    }
  }, []);

  const animateColor = useCallback(
    (opening: boolean) => {
      const btn = toggleBtnRef.current;
      if (!btn) return;
      colorTweenRef.current?.kill();
      const targetColor = opening && changeMenuColorOnOpen ? openMenuButtonColor : menuButtonColor;
      if (prefersReducedMotion() || !changeMenuColorOnOpen) {
        gsap.set(btn, { color: targetColor });
        return;
      }
      colorTweenRef.current = gsap.to(btn, { color: targetColor, delay: 0.18, duration: 0.3, ease: 'power2.out' });
    },
    [openMenuButtonColor, menuButtonColor, changeMenuColorOnOpen]
  );

  useEffect(() => {
    const btn = toggleBtnRef.current;
    if (!btn) return;
    const targetColor = open && changeMenuColorOnOpen ? openMenuButtonColor : menuButtonColor;
    gsap.set(btn, { color: targetColor });
  }, [changeMenuColorOnOpen, menuButtonColor, openMenuButtonColor, open]);

  const animateText = useCallback((opening: boolean) => {
    const inner = textInnerRef.current;
    if (!inner) return;
    textCycleAnimRef.current?.kill();
    if (prefersReducedMotion()) {
      gsap.set(inner, { yPercent: opening ? -50 : 0 });
      return;
    }
    // The toggle always renders both lines ("Menu" over "Close"); opening
    // slides the inner column up by one line. The upstream version cycled
    // the words through state — this DOM-only slide keeps the same read.
    textCycleAnimRef.current = gsap.to(inner, {
      yPercent: opening ? -50 : 0,
      duration: 0.45,
      ease: 'power4.out',
    });
  }, []);

  // Drive animation from the controlled open state (toggle, Esc, click-away,
  // link tap and route change all land here).
  useEffect(() => {
    if (open === prevOpenRef.current) return;
    const opening = open;
    prevOpenRef.current = open;
    if (opening) {
      onMenuOpen?.();
      playOpen();
      animateIcon(true);
      animateColor(true);
      animateText(true);
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
      focusTimerRef.current = setTimeout(() => {
        panelFocusable()[0]?.focus({ preventScroll: true });
      }, prefersReducedMotion() ? 0 : 450);
    } else {
      onMenuClose?.();
      playClose();
      animateIcon(false);
      animateColor(false);
      animateText(false);
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
      const panel = panelRef.current;
      if (panel && panel.contains(document.activeElement)) {
        toggleBtnRef.current?.focus({ preventScroll: true });
      }
    }
  }, [open, playOpen, playClose, animateIcon, animateColor, animateText, onMenuOpen, onMenuClose, panelFocusable]);

  useEffect(() => () => {
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
  }, []);

  // Body scroll-lock while open (with scrollbar compensation).
  useEffect(() => {
    if (!open) return;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevPaddingRight = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPaddingRight;
    };
  }, [open]);

  // Esc closes.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  // Click-away closes.
  useEffect(() => {
    if (!closeOnClickAway || !open) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        panelRef.current && !panelRef.current.contains(target) &&
        toggleBtnRef.current && !toggleBtnRef.current.contains(target)
      ) {
        onOpenChange(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [closeOnClickAway, open, onOpenChange]);

  const handlePanelKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'Tab') return;
    const links = panelFocusable();
    if (!links.length) return;
    const active = document.activeElement;
    const first = links[0];
    const last = links[links.length - 1];
    if (event.shiftKey && active === first) {
      event.preventDefault();
      toggleBtnRef.current?.focus({ preventScroll: true });
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      toggleBtnRef.current?.focus({ preventScroll: true });
    }
  };

  const handleToggleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'Tab' || !event.shiftKey || !open) return;
    const links = panelFocusable();
    const last = links[links.length - 1];
    if (last) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    }
  };

  const prelayerColors = (() => {
    const raw = colors && colors.length ? colors.slice(0, 4) : ['#241d16', '#3d3227'];
    const arr = [...raw];
    if (arr.length >= 3) arr.splice(Math.floor(arr.length / 2), 1);
    return arr;
  })();

  return (
    <div
      className={`sm-scope ${className ? className + ' ' : ''}relative`}
      style={accentColor ? ({ ['--sm-accent' as never]: accentColor } as React.CSSProperties) : undefined}
      data-position={position}
      data-open={open || undefined}
    >
      <button
        ref={toggleBtnRef}
        className="sm-toggle"
        style={{ color: open && changeMenuColorOnOpen ? openMenuButtonColor : menuButtonColor }}
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls="staggered-menu-panel"
        aria-haspopup="dialog"
        onClick={() => onOpenChange(!open)}
        onKeyDown={handleToggleKeyDown}
        type="button"
      >
        <span className="sm-toggle-textWrap" aria-hidden="true">
          <span ref={textInnerRef} className="sm-toggle-textInner">
            <span className="sm-toggle-line">Menu</span>
            <span className="sm-toggle-line">Close</span>
          </span>
        </span>
        <span ref={iconRef} className="sm-icon" aria-hidden="true">
          <span ref={plusHRef} className="sm-icon-line" />
          <span ref={plusVRef} className="sm-icon-line sm-icon-line-v" />
        </span>
      </button>

      <div className="sm-scrim" aria-hidden="true" />

      <div ref={preLayersRef} className="sm-prelayers" aria-hidden="true">
        {prelayerColors.map((c, i) => (
          <div
            key={i}
            className="sm-prelayer"
            style={{ background: c }}
          />
        ))}
      </div>

      <aside
        id="staggered-menu-panel"
        ref={panelRef}
        className="staggered-menu-panel"
        aria-hidden={!open}
        inert={!open}
        aria-label="Site menu"
        onKeyDown={handlePanelKeyDown}
      >
        <div className="sm-panel-inner">
          <ul className="sm-panel-list" role="list" data-numbering={displayItemNumbering || undefined}>
            {items && items.length ? items.map((it, idx) => {
              const itemClass = 'sm-panel-item';
              const inner = (
                <span className="sm-panel-itemLabel">{it.label}</span>
              );
              return (
                <li className="sm-panel-itemWrap" key={it.label + idx}>
                  {it.onClick ? (
                    <button
                      type="button"
                      className={itemClass}
                      aria-label={it.ariaLabel}
                      data-index={idx + 1}
                      disabled={it.disabled}
                      onClick={() => {
                        onOpenChange(false);
                        it.onClick?.();
                      }}
                    >
                      {inner}
                    </button>
                  ) : it.link?.startsWith('/') ? (
                    <Link
                      href={it.link}
                      className={itemClass}
                      aria-label={it.ariaLabel}
                      aria-current={it.current ? 'page' : undefined}
                      data-index={idx + 1}
                      onClick={() => onOpenChange(false)}
                    >
                      {inner}
                    </Link>
                  ) : (
                    <a
                      href={it.link ?? '#'}
                      className={itemClass}
                      aria-label={it.ariaLabel}
                      aria-current={it.current ? 'page' : undefined}
                      data-index={idx + 1}
                      onClick={() => onOpenChange(false)}
                    >
                      {inner}
                    </a>
                  )}
                </li>
              );
            }) : null}
          </ul>

          {displaySocials && socialItems && socialItems.length > 0 && (
            <div className="sm-socials" aria-label="Social links">
              <h3 className="sm-socials-title">Socials</h3>
              <ul className="sm-socials-list" role="list">
                {socialItems.map((s, i) => (
                  <li key={s.label + i} className="sm-socials-item">
                    {s.link.startsWith('http') ? (
                      <a href={s.link} target="_blank" rel="noopener noreferrer" className="sm-socials-link">
                        {s.label}
                      </a>
                    ) : (
                      <a href={s.link} className="sm-socials-link">
                        {s.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </aside>

      <style>{`
.sm-scope { --sm-accent: var(--primary); }
.sm-scope .sm-toggle { position: relative; z-index: 30; display: inline-flex; align-items: center; gap: 0.3rem; background: transparent; border: none; cursor: pointer; color: var(--ink); font-weight: 500; font-size: 0.875rem; line-height: 1; overflow: visible; padding: 0.5rem 0.25rem; border-radius: 6px; }
.sm-scope .sm-toggle:focus-visible { outline: 2px solid var(--sm-accent); outline-offset: 3px; }
.sm-scope .sm-toggle-textWrap { position: relative; margin-right: 0.45em; display: inline-block; height: 1em; min-width: 3.1em; overflow: hidden; white-space: nowrap; text-align: left; }
.sm-scope .sm-toggle-textInner { display: flex; flex-direction: column; line-height: 1; }
.sm-scope .sm-toggle-line { display: block; height: 1em; line-height: 1; }
.sm-scope .sm-icon { position: relative; width: 14px; height: 14px; flex: 0 0 14px; display: inline-flex; align-items: center; justify-content: center; will-change: transform; }
.sm-scope .sm-icon-line { position: absolute; left: 50%; top: 50%; width: 100%; height: 2px; background: currentColor; border-radius: 2px; transform: translate(-50%, -50%); will-change: transform; }
.sm-scope .sm-scrim { position: fixed; inset: 0; z-index: 4; background: rgba(28, 19, 13, 0.42); opacity: 0; pointer-events: none; transition: opacity 300ms ease; }
.sm-scope[data-open] .sm-scrim { opacity: 1; pointer-events: auto; }
.sm-scope .sm-prelayers { position: fixed; top: 0; right: 0; height: 100dvh; width: min(430px, 100vw); pointer-events: none; z-index: 5; overflow: hidden; }
.sm-scope[data-position='left'] .sm-prelayers { right: auto; left: 0; }
.sm-scope .sm-prelayer { position: absolute; top: 0; right: 0; height: 100%; width: 100%; transform: translateX(100%); }
.sm-scope[data-position='left'] .sm-prelayer { transform: translateX(-100%); }
.sm-scope[data-position='left'] .sm-prelayer { right: auto; left: 0; }
.sm-scope .staggered-menu-panel { position: fixed; top: 0; right: 0; height: 100dvh; width: min(430px, 100vw); background: var(--surface-pearl, #fffdf8); color: var(--ink); border-left: 1px solid var(--hairline); box-shadow: -18px 0 48px rgba(60, 35, 15, 0.18); display: flex; flex-direction: column; padding: 5.75rem 2rem 2rem 2rem; overflow-y: auto; z-index: 10; transform: translateX(100%); }
.sm-scope[data-position='left'] .staggered-menu-panel { transform: translateX(-100%); }
.sm-scope[data-position='left'] .staggered-menu-panel { right: auto; left: 0; border-left: none; border-right: 1px solid var(--hairline); }
.sm-scope .sm-panel-inner { flex: 1; display: flex; flex-direction: column; gap: 1.25rem; min-height: 0; }
.sm-scope .sm-panel-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.65rem; }
.sm-scope .sm-panel-itemWrap { position: relative; overflow: hidden; line-height: 1; }
.sm-scope a.sm-panel-item, .sm-scope button.sm-panel-item { position: relative; color: var(--ink); font-weight: 600; font-size: clamp(2rem, 7vw, 3rem); cursor: pointer; line-height: 1.08; letter-spacing: -0.03em; text-transform: uppercase; transition: color 200ms ease; display: inline-block; text-decoration: none; padding-right: 1.9em; max-width: 100%; }
.sm-scope button.sm-panel-item { background: transparent; border: 0; padding: 0; padding-right: 1.9em; font: inherit; text-align: left; }
.sm-scope button.sm-panel-item:disabled { opacity: 0.6; cursor: wait; }
.sm-scope .sm-panel-itemLabel { display: inline-block; will-change: transform; transform-origin: 50% 100%; }
.sm-scope .sm-panel-item:hover, .sm-scope .sm-panel-item:focus-visible { color: var(--sm-accent); }
.sm-scope a.sm-panel-item[aria-current='page'] { color: var(--sm-accent); }
.sm-scope .sm-panel-item:focus-visible { outline: 2px solid var(--sm-accent); outline-offset: 4px; border-radius: 4px; }
.sm-scope .sm-panel-list[data-numbering] { counter-reset: smItem; }
.sm-scope .sm-panel-list[data-numbering] .sm-panel-item::after { counter-increment: smItem; content: counter(smItem, decimal-leading-zero); position: absolute; top: 0.35em; right: 0.35em; font-size: 0.8rem; font-weight: 500; color: var(--sm-accent); letter-spacing: 0; pointer-events: none; user-select: none; opacity: var(--sm-num-opacity, 0); }
.sm-scope .sm-socials { margin-top: auto; padding-top: 2rem; display: flex; flex-direction: column; gap: 0.75rem; }
.sm-scope .sm-socials-title { margin: 0; font-size: 0.85rem; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--sm-accent); font-family: var(--font-text); }
.sm-scope .sm-socials-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: row; align-items: center; gap: 1.1rem; flex-wrap: wrap; }
.sm-scope a.sm-socials-link { font-size: 1.05rem; font-weight: 500; color: var(--ink-muted-80, #4a423a); text-decoration: none; position: relative; display: inline-block; padding: 2px 0; transition: color 200ms ease, opacity 300ms ease; }
.sm-scope .sm-socials-list:hover .sm-socials-link:not(:hover) { opacity: 0.45; }
.sm-scope .sm-socials-list:focus-within .sm-socials-link:not(:focus-visible) { opacity: 0.45; }
.sm-scope .sm-socials-link:hover, .sm-scope .sm-socials-link:focus-visible { color: var(--sm-accent); opacity: 1; }
.sm-scope .sm-socials-link:focus-visible { outline: 2px solid var(--sm-accent); outline-offset: 3px; border-radius: 4px; }
@media (min-width: 1024px) {
  .sm-scope .staggered-menu-panel { width: clamp(340px, 32vw, 440px); }
  .sm-scope .sm-prelayers { width: clamp(340px, 32vw, 440px); }
  .sm-scope .sm-panel-item { font-size: clamp(2.4rem, 3.4vw, 3.1rem); }
}
@media (max-width: 640px) {
  .sm-scope .staggered-menu-panel { width: 100vw; padding: 5.5rem 1.5rem 1.75rem 1.5rem; }
  .sm-scope .sm-prelayers { width: 100vw; }
}
@media (prefers-reduced-motion: reduce) {
  .sm-scope .sm-scrim { transition: none; }
  .sm-scope .sm-panel-item, .sm-scope .sm-socials-link { transition: none; }
}
      `}</style>
    </div>
  );
};

export default StaggeredMenu;
