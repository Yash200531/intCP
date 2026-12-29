'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignLeft,
  Check,
  Copy,
  Download,
  Eraser,
  RotateCcw,
  Trash2,
  Undo2,
  Wrench,
} from 'lucide-react';
import LatticeLoader from '@/components/reactbits/LatticeLoader';
import type { EditorTool } from '@/components/compiler/EditorSideTools';
import EngineLoading from '@/components/compiler/EngineLoading';
import CallChip, { formatCallChipElapsed } from '@/components/reactbits/CallChip';
import { runJava, truncateForDisplay, type JavaProgress, type JavaRunResult } from '@/lib/javaRunner';
import { extractEditableSolution, fixJavaCode, formatJavaCode } from '@/lib/editorTools';
import type { LogicTemplate } from '@/lib/logicMode';
import { readYoursLogicHistory, saveYoursLogicRun } from '@/lib/yoursPlaygroundSync';
import { useSession } from '@/components/auth/useSession';

function normalizeLines(text: string): string[] {
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim());
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

type LogicStatus = 'idle' | 'running' | 'passed' | 'failed' | 'error';

type PendingConfirm = {
  message: string;
  confirmLabel: string;
  run: () => void;
};

const ERASED_STUB = `class Solution {
    // Your logic was erased. Write it here, then press Run.
}
`;

export default function LogicPlayground({
  template,
  solutionCode,
  syncScope,
}: {
  template: LogicTemplate;
  /** The walkthrough's Java solution from the Code Solutions section above,
   * for the "Import from above" tool. */
  solutionCode?: string;
  /** Server-authenticated user ID; absent on public walkthrough practice. */
  syncScope?: string;
}) {
  const { status: sessionStatus, user: sessionUser } = useSession();
  const effectiveSyncScope = syncScope && sessionStatus === 'authenticated' && sessionUser.id === syncScope ? syncScope : null;
  const [code, setCode] = useState(template.starter);
  const [status, setStatus] = useState<LogicStatus>('idle');
  const [progress, setProgress] = useState<JavaProgress | null>(null);
  const [result, setResult] = useState<JavaRunResult | null>(null);
  const [hasRunOnce, setHasRunOnce] = useState(false);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  const [copied, setCopied] = useState(false);
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const savedHistory = useMemo(() => {
    void historyRefresh;
    return typeof window !== 'undefined' && effectiveSyncScope
      ? readYoursLogicHistory(effectiveSyncScope, template.slug)
      : [];
  }, [effectiveSyncScope, template.slug, historyRefresh]);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const codeRef = useRef<HTMLTextAreaElement>(null);
  const logicGutterRef = useRef<HTMLDivElement>(null);

  // Auto-grow the editor with the code (CSS max-height caps it; beyond the
  // cap the textarea scrolls internally instead of stretching the page).
  useEffect(() => {
    const el = codeRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [code]);

  // Keep the dedicated Yours-launched tab on the currently selected problem,
  // but only when both pages still carry the same authenticated account scope.
  useEffect(() => {
    if (!effectiveSyncScope || typeof window === 'undefined') return;
    const openSlug = (slug: unknown, scope: unknown) => {
      if (scope !== effectiveSyncScope || typeof slug !== 'string' || !/^[a-z0-9-]{1,120}$/.test(slug) || slug === template.slug) return;
      window.location.assign(`/playground?problem=${encodeURIComponent(slug)}&from=yours`);
    };
    const channelName = `intcp-yours-sync:${encodeURIComponent(effectiveSyncScope)}`;
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(channelName);
      channel.onmessage = (event: MessageEvent<unknown>) => {
        const data = event.data as { type?: unknown; scope?: unknown; slug?: unknown } | null;
        if (data?.type === 'open') openSlug(data.slug, data.scope);
      };
    } catch { /* storage events remain available */ }
    const key = `intcp:yours-open:${encodeURIComponent(effectiveSyncScope)}`;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key || !event.newValue) return;
      try { const value = JSON.parse(event.newValue) as { scope?: unknown; slug?: unknown }; openSlug(value.slug, value.scope); } catch { /* malformed browser-local value */ }
    };
    window.addEventListener('storage', onStorage);
    return () => { window.removeEventListener('storage', onStorage); channel?.close(); };
  }, [effectiveSyncScope, template.slug]);

  const running = status === 'running';

  const modifiedFromStarter = code !== template.starter;
  const importedSolution = solutionCode ? extractEditableSolution(solutionCode) : null;

  function resetRunState() {
    setResult(null);
    setStatus('idle');
  }

  /** Replace the editable logic, keeping a one-click undo point first. */
  function applyCode(next: string, message?: string) {
    if (next === code) {
      setNotice(message ?? 'No change.');
      setConfirm(null);
      return;
    }
    setUndoStack((stack) => [...stack.slice(-19), code]);
    setCode(next);
    resetRunState();
    setConfirm(null);
    setCopied(false);
    if (message) setNotice(message);
  }

  /** Ask first only when the step would overwrite work that differs from the starter. */
  function guardOverwrite(pending: PendingConfirm) {
    if (modifiedFromStarter && code.trim().length > 0) {
      setConfirm(pending);
      setNotice(null);
    } else {
      pending.run();
    }
  }

  function handleFormat() {
    const formatted = formatJavaCode(code);
    if (formatted === code) {
      setNotice('Already formatted.');
      return;
    }
    applyCode(formatted, 'Formatted.');
  }

  function handleFix() {
    const { code: fixed, changes } = fixJavaCode(code, {
      publicClassName: 'Solution',
      logicMode: true,
    });
    if (fixed === code) {
      setNotice('Fix found nothing to change. It tidies imports and the class name only - logic mistakes still need a run to see.');
      return;
    }
    applyCode(fixed, changes.length > 0 ? `Fixed: ${changes.join(' ')}` : 'Fixed imports / class name.');
  }

  function handleImport() {
    if (!importedSolution) return;
    if (importedSolution === code) {
      setNotice('That is already the solution from above.');
      return;
    }
    guardOverwrite({
      message: 'Import the solution from the Code Solutions section above? Your current logic will be replaced (Undo brings it back).',
      confirmLabel: 'Import it',
      run: () => applyCode(importedSolution, 'Imported the Java solution from above. Press Run to check it against the harness.'),
    });
  }

  function handleReset() {
    if (!modifiedFromStarter) {
      setNotice('Already at the starter logic.');
      return;
    }
    guardOverwrite({
      message: 'Reset back to the starter logic? Your current edits will be replaced (Undo brings them back).',
      confirmLabel: 'Reset it',
      run: () => applyCode(template.starter, 'Reset to the starter logic.'),
    });
  }

  function handleClean() {
    resetRunState();
    setConfirm(null);
    setNotice('Output cleared. Your code is untouched.');
  }

  function handleErase() {
    if (code === ERASED_STUB) {
      setNotice('Already erased.');
      return;
    }
    guardOverwrite({
      message: 'Erase your logic? Only the Solution part is cleared - the fixed imports and harness stay (Undo brings your logic back).',
      confirmLabel: 'Erase it',
      run: () => applyCode(ERASED_STUB, 'Erased. The fixed harness is untouched - write your logic, then Run.'),
    });
  }

  function handleUndo() {
    const previous = undoStack[undoStack.length - 1];
    if (previous === undefined) {
      setNotice('Nothing to undo.');
      return;
    }
    setUndoStack((stack) => stack.slice(0, -1));
    setCode(previous);
    resetRunState();
    setConfirm(null);
    setCopied(false);
    setNotice('Undone.');
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setNotice('Code copied.');
    } catch {
      setNotice('The browser blocked copying - select the code and copy it manually.');
    }
  }

  async function handleRun() {
    if (status === 'running') return;
    setStatus('running');
    setSaveNotice(null);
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

    if (!runResult.ok || runResult.timedOut) {
      setStatus('error');
      if (effectiveSyncScope) setSaveNotice('Not saved — compile or run failed. Only a complete test pass is saved.');
      return;
    }
    const actual = normalizeLines(runResult.stdout);
    const expected = template.expectedLines.map((line) => line.trim());
    const passed =
      actual.length === expected.length && actual.every((line, index) => line === expected[index]);
    setStatus(passed ? 'passed' : 'failed');
    if (passed && effectiveSyncScope) {
      const testCount = expected.length;
      const saved = saveYoursLogicRun(syncScope, {
        slug: template.slug,
        code,
        output: runResult.stdout,
        passedTests: testCount,
        totalTests: testCount,
        elapsedMs: (runResult.compileMs ?? 0) + (runResult.generateMs ?? 0) + (runResult.runMs ?? 0),
        runAt: Date.now(),
      });
      if (saved) {
        setHistoryRefresh((value) => value + 1);
        setSaveNotice(`Saved — all ${testCount} test cases passed.`);
      } else {
        setSaveNotice('All tests passed, but this browser could not save the result.');
      }
    } else if (effectiveSyncScope) {
      setSaveNotice('Not saved — every test case must pass first.');
    }
  }

  const tools: EditorTool[] = [
    { id: 'format', label: 'Format', title: 'Format code (reindent, tidy blank lines)', icon: AlignLeft, onClick: handleFormat, disabled: running },
    { id: 'fix', label: 'Fix', title: 'Fix imports and class name', icon: Wrench, onClick: handleFix, disabled: running },
    ...(importedSolution
      ? [{
          id: 'import',
          label: 'Import',
          title: 'Import the Java solution from the Code Solutions section above',
          icon: Download,
          onClick: handleImport,
          disabled: running,
        } satisfies EditorTool]
      : []),
    { id: 'reset', label: 'Reset', title: 'Reset to the starter logic', icon: RotateCcw, onClick: handleReset, disabled: running },
    { id: 'clean', label: 'Clean', title: 'Clean output (keep your code)', icon: Eraser, onClick: handleClean, disabled: running },
    { id: 'erase', label: 'Erase', title: 'Erase your logic (fixed harness stays)', icon: Trash2, onClick: handleErase, disabled: running },
    { id: 'undo', label: 'Undo', title: 'Undo the last editor tool change', icon: Undo2, onClick: handleUndo, disabled: running || undoStack.length === 0 },
    { id: 'copy', label: copied ? 'Copied' : 'Copy', title: 'Copy code', icon: copied ? Check : Copy, onClick: () => void handleCopy(), disabled: running || code.trim().length === 0 },
  ];

  const runElapsedMs = result
    ? (result.compileMs ?? 0) + (result.generateMs ?? 0) + (result.runMs ?? 0)
    : undefined;
  const lineCount = Math.max(1, code.split('\n').length);

  return (
    <section id="logic-playground" aria-label={template.title}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-[var(--surface-pearl)] px-4 py-2 text-sm font-medium text-ink">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-primary text-[10px] font-bold text-white" aria-hidden="true">Ja</span>
          Logic editor
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-[var(--surface-pearl)] px-3 py-1.5 text-xs font-medium text-ink-muted-80" title="Your code runs in a browser worker; only passing practice results are saved for the signed-in account.">
          Synced with Yours · {template.slug}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <CallChip
            key={`${status}-${runElapsedMs ?? 0}`}
            icon="terminal"
            name="run"
            argument="Solution.java"
            status={running ? 'running' : status === 'error' ? 'error' : status === 'passed' || status === 'failed' ? 'done' : 'idle'}
            expectedMs={2500}
            timerMs={runElapsedMs}
            size={40}
            disabled={running}
            ariaLabel={running ? 'Running…' : status === 'error' ? 'Retry run' : status === 'passed' || status === 'failed' ? `Run again. Last run finished in ${formatCallChipElapsed(runElapsedMs) ?? ''}` : 'Run'}
            onClick={() => void handleRun()}
            onRetry={status === 'error' ? () => void handleRun() : undefined}
            className="shadow-sm"
            style={{ minWidth: '10.5rem', justifyContent: 'center' }}
          />
        </div>
      </div>

      <div className="mb-3 rounded-2xl border border-hairline bg-[var(--surface-pearl)] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="m-0 text-base font-semibold text-ink">{template.title}</h2>
            <p className="m-0 mt-1 text-sm leading-relaxed text-ink-muted-80">{template.instructions}</p>
          </div>
          <span className="shrink-0 rounded-full border border-hairline px-2.5 py-1 text-xs font-medium text-ink-muted-80">{template.expectedLines.length} practice tests</span>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {template.expectedLines.map((expected, index) => {
            const testCase = template.testCases?.[index];
            return (
              <div key={`${index}-${expected}`} className="min-w-0 rounded-xl border border-hairline bg-canvas p-3 text-xs text-ink-muted-80">
                <span className="font-semibold text-ink">{testCase?.label ?? `Case ${index + 1}`}</span>
                {testCase && <code className="mt-2 block break-all rounded-md border border-hairline bg-canvas-parchment/60 px-2 py-1.5 font-mono">input: {testCase.input}</code>}
                <code className="mt-1 block break-all rounded-md border border-hairline bg-canvas-parchment/60 px-2 py-1.5 font-mono">expected: {testCase?.expected ?? expected}</code>
              </div>
            );
          })}
        </div>
      </div>

      {running && <div className="mb-3"><EngineLoading progress={progress} compact /></div>}
      {confirm && (
        <div role="alert" className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-canvas-parchment/70 p-3">
          <p className="m-0 text-sm leading-relaxed text-ink">{confirm.message}</p>
          <span className="inline-flex gap-2">
            <button type="button" onClick={confirm.run} className="rounded-full bg-primary px-4 py-1.5 text-[13px] font-semibold text-white">{confirm.confirmLabel}</button>
            <button type="button" onClick={() => setConfirm(null)} className="rounded-full border border-hairline px-4 py-1.5 text-[13px] font-medium text-ink">Cancel</button>
          </span>
        </div>
      )}
      {notice && !confirm && <p aria-live="polite" className="m-0 mb-3 text-[13px] leading-relaxed text-ink-muted-80">{notice}</p>}

      <div className="overflow-hidden rounded-2xl border border-hairline shadow-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-hairline bg-[#f7f7f5] px-3 py-2 sm:px-4 dark:bg-[#151a21]">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary text-[11px] font-bold text-white" aria-hidden="true">Ja</span>
            Solution.java
            <span className="hidden text-xs font-normal text-ink-muted-48 sm:inline">browser-only · edit the method logic</span>
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-1" role="toolbar" aria-label="Logic editor tools">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  title={tool.title}
                  aria-label={tool.title}
                  disabled={tool.disabled}
                  onClick={tool.onClick}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-ink transition-colors hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden md:inline">{tool.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex h-[400px] sm:h-[460px] bg-[#fff] dark:bg-[#0d1117]">
          <div ref={logicGutterRef} className="w-11 shrink-0 overflow-hidden bg-[#f7f7f5] py-4 pr-2 text-right font-mono text-base leading-[1.6] text-[#a39e93] select-none dark:bg-[#151a21] dark:text-[#6e7681] sm:w-12 sm:text-[14px]" aria-hidden="true">
            {Array.from({ length: lineCount }, (_, idx) => <div key={idx}>{idx + 1}</div>)}
          </div>
          <label htmlFor={`logic-code-${template.slug}`} className="sr-only">Your Solution logic</label>
          <textarea
            ref={codeRef}
            id={`logic-code-${template.slug}`}
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
              setCopied(false);
              setSaveNotice(null);
              if (status === 'passed' || status === 'failed' || status === 'error') setStatus('idle');
            }}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-label="Your Solution logic"
            onScroll={(event) => { if (logicGutterRef.current) logicGutterRef.current.scrollTop = event.currentTarget.scrollTop; }}
            className="h-full min-w-0 flex-1 resize-none overflow-auto whitespace-pre bg-transparent p-4 font-mono text-base leading-[1.6] text-[#24292f] caret-[#c2410c] outline-none dark:text-[#e6edf3] dark:caret-[#f59a6d] sm:text-[14px]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-2 border-t border-hairline bg-[#f7f7f5] px-3 py-2 text-xs text-ink-muted-48 dark:bg-[#151a21] sm:px-4">
          <span>You edit only the Solution method. Imports and harness stay fixed.</span>
          {hasRunOnce && <span className="ml-auto">{runElapsedMs !== undefined ? `${Math.round(runElapsedMs)} ms` : ''}</span>}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        {status === 'passed' && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300"><LatticeLoader status="done" size={18} />Passed every test</span>}
        {status === 'failed' && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-300"><LatticeLoader status="error" size={18} />Some tests still fail</span>}
        {status === 'error' && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700 dark:text-red-300"><LatticeLoader status="error" size={18} />Could not run — see the error below</span>}
      </div>
      {effectiveSyncScope && saveNotice && (
        <p aria-live="polite" className={`m-0 mt-3 text-sm font-medium ${saveNotice.startsWith('Saved') ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}>
          {saveNotice}
        </p>
      )}
      {effectiveSyncScope && savedHistory.length > 0 && (
        <section aria-label="Saved passing logic history" className="docs-card mt-5 p-4">
          <h3 className="m-0 text-sm font-semibold text-ink">Last saved passing runs</h3>
          <ol className="mt-2 space-y-2">
            {savedHistory.slice(0, 5).map((saved) => (
              <li key={`${saved.runAt}-${saved.elapsedMs}`} className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted-80">
                <span>{new Date(saved.runAt).toLocaleString()} · {saved.passedTests}/{saved.totalTests} tests passed</span>
                <button type="button" onClick={() => applyCode(saved.code, 'Restored this saved passing version.')} className="rounded-full border border-hairline px-3 py-1 font-medium text-ink hover:border-primary/50">Restore</button>
              </li>
            ))}
          </ol>
          <p className="m-0 mt-2 text-[11px] text-ink-muted-48">Saved in this browser for your signed-in account; only passing runs are kept.</p>
        </section>
      )}

      <details className="mt-4 rounded-xl border border-hairline bg-[var(--surface-pearl)] p-3">
        <summary className="cursor-pointer text-sm font-medium text-ink">Fixed imports (read-only)</summary>
        <pre className="mt-2 overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink-muted-80">{template.prefix}</pre>
      </details>
      <details className="mt-2 rounded-xl border border-hairline bg-[var(--surface-pearl)] p-3">
        <summary className="cursor-pointer text-sm font-medium text-ink">Fixed test harness (read-only)</summary>
        <pre className="mt-2 max-h-[300px] overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink-muted-80">{template.suffix.trim()}</pre>
      </details>

      {result && !running && (
        <div className="mt-5 grid gap-4 md:grid-cols-2" aria-live="polite">
          <div className="overflow-hidden rounded-2xl border border-hairline">
            <h3 className="m-0 border-b border-hairline bg-[#f7f7f5] px-4 py-2 text-sm font-semibold text-ink dark:bg-[#151a21]">Actual output</h3>
            {result.stdout ? <pre className="m-0 max-h-[240px] overflow-auto whitespace-pre-wrap break-words bg-[#fff] p-4 font-mono text-[13px] leading-relaxed text-[#24292f] dark:bg-[#0d1117] dark:text-[#e6edf3]">{truncateForDisplay(result.stdout)}</pre> : <p className="m-0 bg-canvas p-4 text-sm text-ink-muted-80">No output was printed.</p>}
          </div>
          <div className="overflow-hidden rounded-2xl border border-hairline">
            <h3 className="m-0 border-b border-hairline bg-[#f7f7f5] px-4 py-2 text-sm font-semibold text-ink dark:bg-[#151a21]">Expected output</h3>
            <pre className="m-0 max-h-[240px] overflow-auto whitespace-pre-wrap break-words bg-[#fff] p-4 font-mono text-[13px] leading-relaxed text-[#24292f] dark:bg-[#0d1117] dark:text-[#e6edf3]">{template.expectedLines.join('\n')}</pre>
          </div>
          {(result.error || result.stderr) && (
            <div className="overflow-hidden rounded-2xl border border-red-200 md:col-span-2 dark:border-red-900/50">
              <h3 className="m-0 border-b border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">{result.ok ? 'Program stderr' : 'Compile / run error'}</h3>
              <pre className="m-0 max-h-[240px] overflow-auto whitespace-pre-wrap break-words bg-red-50 p-4 font-mono text-[13px] leading-relaxed text-red-800 dark:bg-red-950/30 dark:text-red-200">{truncateForDisplay(result.error || result.stderr)}</pre>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
