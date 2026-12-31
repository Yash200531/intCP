'use client';

/*
 * /studio — Manim Studio for intCP, full-space workspace: toolbar with
 * the scene name, template tabs, ratio and the orange Run pill; a
 * line-numbered code editor (left) holding a complete Manim-style
 * program (every template, incl. Custom, freely editable) and a
 * player column (right). No explanatory copy: toolbar, editor,
 * player, error line only. The code is parsed by the
 * restricted parser in studioLogic.ts — no Python runs, nothing is
 * uploaded, rendering is the existing client SVG Stage.
 */

import { useCallback, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Clapperboard, Moon, Play, Sun } from 'lucide-react';
import PilotFooter from '@/components/pilots/PilotFooter';
import PilotPillNav from '@/components/pilots/PilotPillNav';
import PilotHoloBackdrop from '@/components/pilots/PilotHoloBackdrop';
import { useSharedTheme } from '@/components/pilots/useSharedTheme';
import { useThemeShift } from '@/components/pilots/useThemeShift';
import StudioScene from './StudioScene';
import StudioPlayer from './StudioPlayer';
import {
  STUDIO_TEMPLATES,
  getStudioTemplate,
  parseStudioCode,
  type StudioProgram,
  type StudioTemplateId,
} from './studioLogic';

const RATIOS = ['16 / 9', '4 / 3', '1 / 1'] as const;

function initialCodeByTemplate(): Record<StudioTemplateId, string> {
  return Object.fromEntries(
    STUDIO_TEMPLATES.map((t) => [t.id, t.defaultCode]),
  ) as Record<StudioTemplateId, string>;
}

export default function StudioWorkspace() {
  const rootRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const gutterInnerRef = useRef<HTMLDivElement>(null);
  const { dark, ready, toggleTheme } = useSharedTheme();
  useThemeShift(rootRef, ready ? dark : undefined);

  const [templateId, setTemplateId] = useState<StudioTemplateId>('shape-transform');
  const [codeByTemplate, setCodeByTemplate] = useState(initialCodeByTemplate);
  const [program, setProgram] = useState<StudioProgram>(() => {
    const parsed = parseStudioCode(STUDIO_TEMPLATES[0].defaultCode);
    if (!parsed.ok) throw new Error('default studio template failed to parse');
    return parsed.program;
  });
  const [error, setError] = useState<string | null>(null);
  const [resetId, setResetId] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [rate, setRate] = useState(1);
  const [ratio, setRatio] = useState<(typeof RATIOS)[number]>('16 / 9');

  const template = getStudioTemplate(templateId);
  const code = codeByTemplate[templateId];
  const lineCount = useMemo(() => code.split('\n').length, [code]);
  const editorHeightPx = Math.round(Math.min(Math.max(lineCount, 1), 32) * 22.275 + 28);
  const duration = program.duration;

  const runScene = useCallback((nextCode: string, play: boolean) => {
    const parsed = parseStudioCode(nextCode);
    if (!parsed.ok) {
      setError(parsed.error);
      return false;
    }
    setError(null);
    setProgram(parsed.program);
    setAutoPlay(play);
    setResetId((v) => v + 1);
    return true;
  }, []);

  const onRun = useCallback(() => {
    runScene(code, true);
  }, [runScene, code]);

  const onSelectTemplate = useCallback(
    (id: StudioTemplateId) => {
      setTemplateId(id);
      runScene(codeByTemplate[id], false);
    },
    [runScene, codeByTemplate],
  );

  const onCodeChange = useCallback(
    (value: string) => {
      setCodeByTemplate((prev) => ({ ...prev, [templateId]: value }));
      setError(null);
    },
    [templateId],
  );

  const onEditorScroll = useCallback((top: number) => {
    // Gutter is overflow:hidden at fixed height; only the inner transform
    // moves the numbers. Setting gutter.scrollTop too would double-apply.
    if (gutterRef.current) gutterRef.current.scrollTop = 0;
    if (gutterInnerRef.current) {
      gutterInnerRef.current.style.transform = `translateY(${-top}px)`;
    }
  }, []);

  return (
    <div ref={rootRef} className="a1-root" data-theme={dark ? 'dark' : 'light'}>
      <PilotPillNav currentHref="/studio" />

      <div className="studio-wrap">
        <div aria-hidden="true" className="studio-backdrop">
          <PilotHoloBackdrop dark={dark} accent="ember" variation={4} soft />
        </div>


        <header className="studio-head">
          <h1 className="studio-h1">
            <span>int</span><span className="studio-title-accent">CP</span> Studio
          </h1>
          <p className="studio-sub">We render entirely in your browser.</p>
        </header>

        <section className="studio-panel" aria-label="Manim Studio editor and player">
          <div className="studio-toolbar">
            <div className="studio-toolbar-left">
              <span className="studio-scene-name" title={program.title}>
                {program.title}
              </span>
              <div className="studio-tabs" role="tablist" aria-label="Scene templates">
                {STUDIO_TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={t.id === templateId}
                    className={`studio-tab${t.id === templateId ? ' is-active' : ''}`}
                    onClick={() => onSelectTemplate(t.id)}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="studio-toolbar-right">
              <label className="studio-ratio">
                Ratio
                <select
                  value={ratio}
                  onChange={(event) => setRatio(event.target.value as (typeof RATIOS)[number])}
                  aria-label="Stage ratio"
                >
                  {RATIOS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" className="studio-run" onClick={onRun}>
                <Play size={16} aria-hidden="true" /> Run scene
              </button>
            </div>
          </div>

          <div className="studio-grid">
            <div className="studio-editor-pane">
              <div className="studio-pane-head">
                <span className="studio-pane-title">
                  <Clapperboard size={15} aria-hidden="true" /> {template.name} scene code
                </span>
              </div>
              <label className="sr-only" htmlFor="studio-code">
                Manim scene code for {template.name}
              </label>
              <div
                className="studio-editor-shell"
                style={{ '--studio-editor-height': `${editorHeightPx}px` } as CSSProperties}
              >
                <div ref={gutterRef} className="studio-gutter" aria-hidden="true">
                  <div ref={gutterInnerRef} className="studio-gutter-inner">
                    {Array.from({ length: lineCount }, (_, i) => (
                      <span key={i}>{i + 1}</span>
                    ))}
                  </div>
                </div>
                <textarea
                  id="studio-code"
                  className="studio-code"
                  value={code}
                  onChange={(event) => onCodeChange(event.target.value)}
                  onScroll={(event) => onEditorScroll(event.currentTarget.scrollTop)}
                  placeholder="from manim import * ..."
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  rows={18}
                  aria-describedby={error ? 'studio-code-error' : undefined}
                />
              </div>
              {error && (
                <p id="studio-code-error" className="studio-error" role="alert">
                  {error}
                </p>
              )}
            </div>

            <div className="studio-player-pane">
              <div className="studio-pane-head">
                <span className="studio-pane-title">{program.title}</span>
                <label className="studio-speed">
                  Speed
                  <input
                    type="range"
                    min={0.25}
                    max={3}
                    step={0.25}
                    value={rate}
                    onChange={(event) => setRate(Number(event.target.value))}
                    aria-label="Playback speed"
                  />
                  <span className="studio-speed-val">{rate.toFixed(2).replace(/\.?0+$/, '')}×</span>
                </label>
              </div>
              <StudioPlayer
                key={resetId}
                title={program.title}
                duration={duration}
                rate={rate}
                autoPlay={autoPlay}
                aspect={ratio}
                render={(t) => <StudioScene program={program} time={t} />}
              />

            </div>
          </div>
        </section>

      </div>

      <PilotFooter />

      <div className="a1-tools">
        <button
          type="button"
          className="a1-tool-btn"
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-pressed={dark}
          onClick={toggleTheme}
        >
          {dark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
