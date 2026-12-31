'use client';

/*
 * /studio — Manim Studio for intCP. Layout follows the reference the
 * owner shared (AnimG playground: code editor left, Run in the header,
 * player right), adapted to intCP's standing calls: everything renders
 * client-side in the browser with the existing SVG Stage renderer —
 * no server Python/Manim rendering, no uploads, no saved video. The
 * edited code drives the render through the restricted parser in
 * studioLogic.ts (plain assignments only, never eval).
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clapperboard, Moon, Play, Sun } from 'lucide-react';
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
  studioDuration,
  type StudioConfig,
  type StudioTemplateId,
  type StudioTrace,
} from './studioLogic';

interface ParsedScene {
  config: StudioConfig;
  trace: StudioTrace;
}

function initialCodeByTemplate(): Record<StudioTemplateId, string> {
  return Object.fromEntries(
    STUDIO_TEMPLATES.map((t) => [t.id, t.defaultCode]),
  ) as Record<StudioTemplateId, string>;
}

export default function StudioWorkspace() {
  const rootRef = useRef<HTMLDivElement>(null);
  const { dark, ready, toggleTheme } = useSharedTheme();
  useThemeShift(rootRef, ready ? dark : undefined);

  const [templateId, setTemplateId] = useState<StudioTemplateId>('two-pointers');
  const [codeByTemplate, setCodeByTemplate] = useState(initialCodeByTemplate);
  const [scene, setScene] = useState<ParsedScene>(() => {
    const first = STUDIO_TEMPLATES[0];
    const parsed = parseStudioCode(first.id, first.defaultCode);
    if (!parsed.ok) throw new Error('default studio template failed to parse');
    return { config: parsed.config, trace: parsed.trace };
  });
  const [error, setError] = useState<string | null>(null);
  const [resetId, setResetId] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [rate, setRate] = useState(1);

  const template = getStudioTemplate(templateId);
  const code = codeByTemplate[templateId];
  const duration = useMemo(() => studioDuration(scene.trace), [scene.trace]);

  const runScene = useCallback(
    (nextTemplateId: StudioTemplateId, nextCode: string, play: boolean) => {
      const parsed = parseStudioCode(nextTemplateId, nextCode);
      if (!parsed.ok) {
        setError(parsed.error);
        return false;
      }
      setError(null);
      setScene({ config: parsed.config, trace: parsed.trace });
      setRate(parsed.config.speed);
      setAutoPlay(play);
      setResetId((v) => v + 1);
      return true;
    },
    [],
  );

  const onRun = useCallback(() => {
    runScene(templateId, code, true);
  }, [runScene, templateId, code]);

  const onSelectTemplate = useCallback(
    (id: StudioTemplateId) => {
      setTemplateId(id);
      runScene(id, codeByTemplate[id], false);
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

  return (
    <div ref={rootRef} className="a1-root" data-theme={dark ? 'dark' : 'light'}>
      <PilotPillNav currentHref="/studio" />

      <div className="a1-wrap studio-wrap">
        <div aria-hidden="true" className="studio-backdrop">
          <PilotHoloBackdrop dark={dark} accent="ember" variation={4} soft />
        </div>

        <header className="studio-head">
          <span className="a1-eyebrow">
            <span className="a1-eyebrow-new">Studio</span> /studio — your scene, your numbers
          </span>
          <h1 className="a1-h1 studio-h1">Manim Studio</h1>
          <p className="studio-sub">
            Edit the scene code, hit Run, and watch it animate with your own values —
            drawn live in your browser. Nothing renders on the server and nothing uploads.
          </p>
        </header>

        <section className="studio-panel" aria-label="Manim Studio editor and player">
          <div className="studio-toolbar">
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
            <button type="button" className="studio-run" onClick={onRun}>
              <Play size={16} aria-hidden="true" /> Run scene
            </button>
          </div>

          <div className="studio-grid">
            <div className="studio-editor-pane">
              <div className="studio-pane-head">
                <span className="studio-pane-title">
                  <Clapperboard size={15} aria-hidden="true" /> {template.name} scene code
                </span>
                <span className="studio-pane-note">plain assignments only</span>
              </div>
              <label className="sr-only" htmlFor="studio-code">
                Scene code for {template.name}
              </label>
              <textarea
                id="studio-code"
                className="studio-code"
                value={code}
                onChange={(event) => onCodeChange(event.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                rows={11}
                aria-describedby="studio-code-hint studio-code-error"
              />
              {error && (
                <p id="studio-code-error" className="studio-error" role="alert">
                  {error}
                </p>
              )}
              <div id="studio-code-hint" className="studio-hint">
                <p className="studio-hint-title">{template.blurb}</p>
                <ul>
                  {template.fields.map((field) => (
                    <li key={field.key}>
                      <code>{field.key}</code> — {field.hint}
                    </li>
                  ))}
                </ul>
                <p className="studio-hint-note">
                  Change a number, hit Run scene, and the animation follows your values.
                </p>
              </div>
            </div>

            <div className="studio-player-pane">
              <div className="studio-pane-head">
                <span className="studio-pane-title">{scene.config.title}</span>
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
                title={scene.config.title}
                duration={duration}
                rate={rate}
                autoPlay={autoPlay}
                render={(t) => <StudioScene config={scene.config} trace={scene.trace} time={t} />}
              />
              <p className="studio-player-note">
                Play, scrub the timeline, replay or go fullscreen — the controls sit below the
                stage and never cover the animation.
              </p>
            </div>
          </div>
        </section>

        <section className="studio-how" aria-label="How Studio works">
          <div className="studio-how-card">
            <h2>1 · Edit the numbers</h2>
            <p>Swap the array, target or stack steps in the code. Only plain assignments are read — no expressions run.</p>
          </div>
          <div className="studio-how-card">
            <h2>2 · Run the scene</h2>
            <p>The trace is rebuilt from your values and drawn live in the player with the same renderer as the walkthrough scenes.</p>
          </div>
          <div className="studio-how-card">
            <h2>3 · Watch it your way</h2>
            <p>Scrub, replay and fullscreen any run. Finished scenes for every walkthrough live on the Scenes page.</p>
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
