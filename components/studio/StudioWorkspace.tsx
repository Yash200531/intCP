'use client';

/*
 * /studio — Manim Studio for intCP, full-space workspace: toolbar with
 * the scene name, template tabs, ratio and the orange Run pill; a
 * line-numbered code editor (left) holding a complete Manim-style
 * program; and a player column (right) with description, the shared
 * Manim-style controls and subset tips. The code is parsed by the
 * restricted parser in studioLogic.ts — no Python runs, nothing is
 * uploaded, rendering is the existing client SVG Stage.
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clapperboard, Code2, Moon, Play, RotateCcw, Sun } from 'lucide-react';
import PilotFooter from '@/components/pilots/PilotFooter';
import PilotPillNav from '@/components/pilots/PilotPillNav';
import PilotHoloBackdrop from '@/components/pilots/PilotHoloBackdrop';
import { useSharedTheme } from '@/components/pilots/useSharedTheme';
import { useThemeShift } from '@/components/pilots/useThemeShift';
import StudioScene from './StudioScene';
import StudioPlayer from './StudioPlayer';
import {
  STUDIO_TEMPLATES,
  SUPPORTED_SYNTAX,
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
    if (gutterRef.current) gutterRef.current.scrollTop = top;
  }, []);

  return (
    <div ref={rootRef} className="a1-root" data-theme={dark ? 'dark' : 'light'}>
      <PilotPillNav currentHref="/studio" />

      <div className="studio-wrap">
        <div aria-hidden="true" className="studio-backdrop">
          <PilotHoloBackdrop dark={dark} accent="ember" variation={4} soft />
        </div>

        <header className="studio-head">
          <span className="a1-eyebrow">
            <span className="a1-eyebrow-new">Studio</span> /studio — write the whole scene
          </span>
          <h1 className="a1-h1 studio-h1">Manim Studio</h1>
          <p className="studio-sub">
            Write a full Manim-style scene, hit Run, and watch it animate with your code —
            drawn live in your browser. No server rendering, nothing uploads.
          </p>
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
                <span className="studio-pane-note">parsed safely — nothing runs</span>
              </div>
              <label className="sr-only" htmlFor="studio-code">
                Manim scene code for {template.name}
              </label>
              <div className="studio-editor-shell">
                <div ref={gutterRef} className="studio-gutter" aria-hidden="true">
                  {Array.from({ length: lineCount }, (_, i) => (
                    <span key={i}>{i + 1}</span>
                  ))}
                </div>
                <textarea
                  id="studio-code"
                  className="studio-code"
                  value={code}
                  onChange={(event) => onCodeChange(event.target.value)}
                  onScroll={(event) => onEditorScroll(event.currentTarget.scrollTop)}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  rows={18}
                  aria-describedby="studio-code-hint studio-code-error"
                />
              </div>
              {error && (
                <p id="studio-code-error" className="studio-error" role="alert">
                  {error}
                </p>
              )}
              <div id="studio-code-hint" className="studio-hint">
                <p className="studio-hint-title">{template.blurb}</p>
                <p className="studio-hint-sub">Supported subset:</p>
                <ul>
                  {SUPPORTED_SYNTAX.map((line) => (
                    <li key={line}>
                      <code>{line}</code>
                    </li>
                  ))}
                </ul>
                <p className="studio-hint-note">
                  Rewrite any line — shapes, positions, colours, timings — then Run scene.
                  Unsupported lines stop with a plain error and the page stays put.
                </p>
              </div>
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
              <p className="studio-desc">{template.blurb}</p>
              <StudioPlayer
                key={resetId}
                title={program.title}
                duration={duration}
                rate={rate}
                autoPlay={autoPlay}
                aspect={ratio}
                render={(t) => <StudioScene program={program} time={t} />}
              />
              <p className="studio-player-note">
                Play, scrub the timeline, replay or go fullscreen — the controls sit below the
                stage and never cover the animation.
              </p>

              <div className="studio-tips" aria-label="Studio tips">
                <div className="studio-tip">
                  <span className="studio-tip-ic"><Code2 size={16} aria-hidden="true" /></span>
                  <span>
                    <strong>Write Manim Code</strong>
                    <small>Full scene programs with the supported shapes and animations listed left.</small>
                  </span>
                </div>
                <div className="studio-tip">
                  <span className="studio-tip-ic"><Play size={16} aria-hidden="true" /></span>
                  <span>
                    <strong>Run Animation</strong>
                    <small>Hit Run scene and the parser draws your program live in the player — no server render.</small>
                  </span>
                </div>
                <div className="studio-tip">
                  <span className="studio-tip-ic"><RotateCcw size={16} aria-hidden="true" /></span>
                  <span>
                    <strong>Iterate Quickly</strong>
                    <small>Change a line, fix the error if one shows, and re-run — each template keeps your edits.</small>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <p className="studio-more">
          Want the finished animations?{' '}
          <Link href="/manim">
            Browse Scenes <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </p>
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
