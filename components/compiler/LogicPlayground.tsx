'use client';

import { useState } from 'react';
import { CheckCircle2, Play, XCircle } from 'lucide-react';
import EngineLoading from '@/components/compiler/EngineLoading';
import { runJava, truncateForDisplay, type JavaProgress, type JavaRunResult } from '@/lib/javaRunner';
import type { LogicTemplate } from '@/lib/logicMode';

function normalizeLines(text: string): string[] {
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim());
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

type LogicStatus = 'idle' | 'running' | 'passed' | 'failed' | 'error';

export default function LogicPlayground({ template }: { template: LogicTemplate }) {
  const [code, setCode] = useState(template.starter);
  const [status, setStatus] = useState<LogicStatus>('idle');
  const [progress, setProgress] = useState<JavaProgress | null>(null);
  const [result, setResult] = useState<JavaRunResult | null>(null);
  const [hasRunOnce, setHasRunOnce] = useState(false);

  async function handleRun() {
    if (status === 'running') return;
    setStatus('running');
    setResult(null);
    setProgress({
      stage: 'init',
      detail: hasRunOnce
        ? 'Compiling your logic...'
        : 'Loading the Java engine first (about 7.9 MB, once), then running your logic...',
    });
    const fullSource = `${template.prefix}${code}\n${template.suffix}`;
    const runResult = await runJava(fullSource, '', (p) => setProgress(p));
    setResult(runResult);
    setHasRunOnce(true);

    if (!runResult.ok) {
      setStatus('error');
      return;
    }
    const actual = normalizeLines(runResult.stdout);
    const expected = template.expectedLines.map((line) => line.trim());
    const passed =
      actual.length === expected.length && actual.every((line, index) => line === expected[index]);
    setStatus(passed ? 'passed' : 'failed');
  }

  const running = status === 'running';

  return (
    <section id="logic-playground" aria-label={template.title} className="docs-card p-4 sm:p-6">
      <h3 className="m-0 text-lg font-semibold text-ink">{template.title}</h3>
      <p className="m-0 mt-2 text-sm leading-relaxed text-ink-muted-80">{template.instructions}</p>
      <p className="m-0 mt-2 text-xs leading-relaxed text-ink-muted-48">
        You edit only the Solution class below. Imports and the test harness are fixed by intCP and
        shown read-only. First run downloads the Java engine (about 7.9 MB) in your browser; after
        that, runs are smooth. Practice only: the harness tests are visible on this page.
      </p>

      <details className="mt-4 rounded-xl border border-hairline bg-canvas-parchment/60 p-3">
        <summary className="cursor-pointer text-sm font-medium text-ink">
          Fixed imports (read-only)
        </summary>
        <pre className="mt-2 overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink-muted-80">
          {template.prefix}
        </pre>
      </details>

      <label htmlFor={`logic-code-${template.slug}`} className="mb-2 mt-5 block text-sm font-semibold text-ink">
        Your Solution logic
      </label>
      <textarea
        id={`logic-code-${template.slug}`}
        value={code}
        onChange={(event) => {
          setCode(event.target.value);
          if (status === 'passed' || status === 'failed' || status === 'error') setStatus('idle');
        }}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        className="min-h-[260px] w-full resize-y rounded-xl border border-hairline bg-[#101418] p-4 font-mono text-[13px] leading-relaxed text-[#e8eef4] outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
      />

      <details className="mt-4 rounded-xl border border-hairline bg-canvas-parchment/60 p-3">
        <summary className="cursor-pointer text-sm font-medium text-ink">
          Fixed test harness (read-only)
        </summary>
        <pre className="mt-2 max-h-[300px] overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink-muted-80">
          {template.suffix.trim()}
        </pre>
      </details>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void handleRun()}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          {running ? 'Running...' : 'Run my logic'}
        </button>
        {status === 'passed' && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Passed the harness tests
          </span>
        )}
        {status === 'failed' && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-300">
            <XCircle className="h-4 w-4" aria-hidden="true" />
            Not yet — compare actual vs expected below
          </span>
        )}
        {status === 'error' && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700 dark:text-red-300">
            <XCircle className="h-4 w-4" aria-hidden="true" />
            Could not run — see the error below
          </span>
        )}
      </div>

      {running && (
        <div className="mt-5">
          <EngineLoading progress={progress} compact />
        </div>
      )}

      {result && !running && (
        <div className="mt-6 grid gap-5 md:grid-cols-2" aria-live="polite">
          <div>
            <h4 className="m-0 text-sm font-semibold text-ink">Actual output</h4>
            {result.stdout ? (
              <pre className="mt-2 max-h-[240px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-hairline bg-canvas-parchment/70 p-4 font-mono text-[13px] leading-relaxed text-ink">
                {truncateForDisplay(result.stdout)}
              </pre>
            ) : (
              <p className="m-0 mt-2 text-sm text-ink-muted-80">No output was printed.</p>
            )}
          </div>
          <div>
            <h4 className="m-0 text-sm font-semibold text-ink">Expected output</h4>
            <pre className="mt-2 max-h-[240px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-hairline bg-canvas-parchment/70 p-4 font-mono text-[13px] leading-relaxed text-ink">
              {template.expectedLines.join('\n')}
            </pre>
          </div>
          {(result.error || result.stderr) && (
            <div className="md:col-span-2">
              <h4 className="m-0 text-sm font-semibold text-ink">
                {result.ok ? 'Program stderr' : 'Compile / run error'}
              </h4>
              <pre className="mt-2 max-h-[240px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-red-200 bg-red-50 p-4 font-mono text-[13px] leading-relaxed text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
                {truncateForDisplay(result.error || result.stderr)}
              </pre>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
