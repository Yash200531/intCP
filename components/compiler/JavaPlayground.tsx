'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlignLeft,
  Check,
  Copy,
  Eraser,
  Play,
  RotateCcw,
  Trash2,
  Undo2,
  Wrench,
} from 'lucide-react';
import EditorSideTools, { type EditorTool } from '@/components/compiler/EditorSideTools';
import { fixJavaCode, formatJavaCode } from '@/lib/editorTools';
import EngineLoading from '@/components/compiler/EngineLoading';
import LatticeLoader from '@/components/reactbits/LatticeLoader';
import {
  ensureJavaRuntime,
  runJava,
  truncateForDisplay,
  type JavaProgress,
  type JavaRunResult,
} from '@/lib/javaRunner';

const STARTER_CODE = `import java.util.*;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int sum = 0;
        for (int i = 0; i < n; i++) {
            sum += sc.nextInt();
        }
        System.out.println(sum);
    }
}`;

const STARTER_INPUT = `5
1 2 3 4 5`;

const ERASED_SKELETON = `class Main {
    public static void main(String[] args) {
        // Write your code here, then press Run.
    }
}
`;

type PendingConfirm = {
  message: string;
  confirmLabel: string;
  run: () => void;
};

const EXAMPLES: { name: string; code: string; input: string }[] = [
  {
    name: 'Scanner sum',
    code: STARTER_CODE,
    input: STARTER_INPUT,
  },
  {
    name: 'Sort + frequency',
    code: `import java.util.*;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        List<Integer> nums = new ArrayList<>();
        Map<Integer, Integer> freq = new HashMap<>();
        for (int i = 0; i < n; i++) {
            int x = sc.nextInt();
            nums.add(x);
            freq.put(x, freq.getOrDefault(x, 0) + 1);
        }
        Collections.sort(nums, Collections.reverseOrder());
        System.out.println(nums);
        System.out.println("freq3=" + freq.getOrDefault(3, 0));
    }
}`,
    input: `7
3 1 3 5 2 3 1`,
  },
  {
    name: 'Recursion + stack',
    code: `import java.util.*;

class Main {
    static int depth(TreeNode root) {
        if (root == null) return 0;
        return 1 + Math.max(depth(root.left), depth(root.right));
    }

    public static void main(String[] args) {
        TreeNode root = new TreeNode(1);
        root.left = new TreeNode(2);
        root.right = new TreeNode(3);
        root.left.left = new TreeNode(4);
        System.out.println(depth(root));

        String s = "()[]{}";
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) stack.push(c);
        System.out.println(stack.size());
    }
}

class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;
    TreeNode(int val) { this.val = val; }
}`,
    input: '',
  },
];

function formatMs(value?: number): string | null {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  return `${Math.round(value)} ms`;
}

export default function JavaPlayground() {
  const [code, setCode] = useState(STARTER_CODE);
  const [input, setInput] = useState(STARTER_INPUT);
  const [engineReady, setEngineReady] = useState(false);
  const [engineFailed, setEngineFailed] = useState<string | null>(null);
  const [progress, setProgress] = useState<JavaProgress | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<JavaRunResult | null>(null);
  const initStarted = useRef(false);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLTextAreaElement>(null);

  // Auto-grow the editor with the code (CSS max-height caps it; beyond the
  // cap the textarea scrolls internally instead of stretching the page).
  useEffect(() => {
    const el = codeRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [code]);

  const initEngine = useCallback(async () => {
    setEngineFailed(null);
    setProgress({ stage: 'init', detail: 'Downloading the Java engine (about 7.9 MB, once)...' });
    try {
      await ensureJavaRuntime((p) => setProgress(p));
      setEngineReady(true);
      setProgress({ stage: 'ready', detail: 'Java engine ready in your browser.' });
    } catch (error) {
      setEngineReady(false);
      setEngineFailed(
        error instanceof Error
          ? error.message
          : 'The Java engine could not start in this browser. Please try again or use a recent Chrome, Edge, Firefox or Safari.',
      );
    }
  }, []);

  useEffect(() => {
    if (initStarted.current) return;
    initStarted.current = true;
    void initEngine();
  }, [initEngine]);

  async function handleRun() {
    if (running) return;
    setRunning(true);
    setResult(null);
    setProgress(
      engineReady
        ? { stage: 'compile', detail: 'Compiling your Java code...' }
        : { stage: 'init', detail: 'Loading the Java engine first...' },
    );
    try {
      const runResult = await runJava(code, input, (p) => setProgress(p));
      setResult(runResult);
      if (runResult.timedOut) {
        setEngineReady(false);
        initStarted.current = false;
        void initEngine();
      } else if (runResult.ok || runResult.error) {
        setEngineReady(true);
      }
    } finally {
      setRunning(false);
    }
  }

  function applyCode(next: string, message?: string) {
    if (next === code) {
      setNotice(message ?? 'No change.');
      setConfirm(null);
      return;
    }
    setUndoStack((stack) => [...stack.slice(-19), code]);
    setCode(next);
    setResult(null);
    setConfirm(null);
    setCopied(false);
    if (message) setNotice(message);
  }

  function guardOverwrite(pending: PendingConfirm) {
    if (code !== STARTER_CODE && code.trim().length > 0) {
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
    const { code: fixed, changes } = fixJavaCode(code, { publicClassName: 'Main' });
    if (fixed === code) {
      setNotice('Fix found nothing to change. It tidies imports and the class name only - logic mistakes still need a run to see.');
      return;
    }
    applyCode(fixed, changes.length > 0 ? `Fixed: ${changes.join(' ')}` : 'Fixed imports / class name.');
  }

  function handleReset() {
    if (code === STARTER_CODE && input === STARTER_INPUT) {
      setNotice('Already at the starter code and input.');
      return;
    }
    guardOverwrite({
      message: 'Reset code and input back to the starter? Your current edits will be replaced (Undo brings the code back).',
      confirmLabel: 'Reset it',
      run: () => {
        applyCode(STARTER_CODE, 'Reset to the starter code and input.');
        setInput(STARTER_INPUT);
      },
    });
  }

  function handleClean() {
    setResult(null);
    setInput('');
    setConfirm(null);
    setNotice('Output and input cleared. Your code is untouched.');
  }

  function handleErase() {
    if (code === ERASED_SKELETON) {
      setNotice('Already erased.');
      return;
    }
    guardOverwrite({
      message: 'Erase your code? The editor goes back to an empty Main skeleton (Undo brings your code back).',
      confirmLabel: 'Erase it',
      run: () => applyCode(ERASED_SKELETON, 'Erased to an empty Main skeleton.'),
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
    setResult(null);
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

  const tools: EditorTool[] = [
    { id: 'format', label: 'Format', title: 'Format code (reindent, tidy blank lines)', icon: AlignLeft, onClick: handleFormat, disabled: running },
    { id: 'fix', label: 'Fix', title: 'Fix imports and class name', icon: Wrench, onClick: handleFix, disabled: running },
    { id: 'reset', label: 'Reset', title: 'Reset to the starter code and input', icon: RotateCcw, onClick: handleReset, disabled: running },
    { id: 'clean', label: 'Clean', title: 'Clean output and input (keep your code)', icon: Eraser, onClick: handleClean, disabled: running },
    { id: 'erase', label: 'Erase', title: 'Erase your code to an empty Main skeleton', icon: Trash2, onClick: handleErase, disabled: running },
    { id: 'undo', label: 'Undo', title: 'Undo the last editor tool change', icon: Undo2, onClick: handleUndo, disabled: running || undoStack.length === 0 },
    { id: 'copy', label: copied ? 'Copied' : 'Copy', title: 'Copy code', icon: copied ? Check : Copy, onClick: () => void handleCopy(), disabled: running || code.trim().length === 0 },
  ];

  function loadExample(index: number) {
    const example = EXAMPLES[index];
    if (!example) return;
    if (example.code !== code) {
      setUndoStack((stack) => [...stack.slice(-19), code]);
      setCopied(false);
    }
    setConfirm(null);
    setNotice(null);
    setCode(example.code);
    setInput(example.input);
    setResult(null);
  }

  const metaParts = [
    formatMs(result?.compileMs) ? `compile ${formatMs(result?.compileMs)}` : null,
    formatMs(result?.generateMs) ? `generate ${formatMs(result?.generateMs)}` : null,
    formatMs(result?.runMs) ? `run ${formatMs(result?.runMs)}` : null,
  ].filter(Boolean);

  return (
    <section aria-label="Full-code Java playground" className="docs-card p-4 sm:p-6">
      {!engineReady && !engineFailed && (
        <div className="mb-5">
          <EngineLoading progress={progress} />
        </div>
      )}

      {engineFailed && (
        <div role="alert" className="mb-5 rounded-xl border border-hairline bg-canvas-parchment/70 p-4">
          <p className="m-0 text-sm font-semibold text-ink">The Java engine could not load</p>
          <p className="m-0 mt-1 text-sm leading-relaxed text-ink-muted-80">{engineFailed}</p>
          <button
            type="button"
            onClick={() => {
              initStarted.current = false;
              void initEngine();
            }}
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-canvas transition-opacity hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try loading again
          </button>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-ink-muted-80">Examples:</span>
        {EXAMPLES.map((example, index) => (
          <button
            key={example.name}
            type="button"
            onClick={() => loadExample(index)}
            className="rounded-full border border-hairline px-3 py-1.5 text-[13px] font-medium text-ink transition-colors hover:border-primary/50 hover:text-primary"
          >
            {example.name}
          </button>
        ))}
      </div>

      <label htmlFor="java-playground-code" className="mb-2 block text-sm font-semibold text-ink">
        Your Java code
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <EditorSideTools tools={tools} label="Code editor tools" />
        <textarea
          ref={codeRef}
          id="java-playground-code"
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setCopied(false);
          }}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="min-h-[420px] max-h-[70vh] w-full min-w-0 flex-1 resize-y overflow-y-auto rounded-xl border border-hairline bg-[#101418] p-4 font-mono text-[13px] leading-relaxed text-[#e8eef4] outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 sm:min-h-[500px] sm:max-h-[640px]"
        />
      </div>
      <p className="m-0 mt-2 text-xs leading-relaxed text-ink-muted-48">
        Side tools: Format, Fix (imports and class name only - it cannot fix logic mistakes), Reset,
        Clean, Erase, Undo and Copy.
      </p>

      {confirm && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-canvas-parchment/70 p-3">
          <p className="m-0 text-sm leading-relaxed text-ink">{confirm.message}</p>
          <span className="inline-flex gap-2">
            <button
              type="button"
              onClick={confirm.run}
              className="rounded-full bg-primary px-4 py-1.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
            >
              {confirm.confirmLabel}
            </button>
            <button
              type="button"
              onClick={() => setConfirm(null)}
              className="rounded-full border border-hairline px-4 py-1.5 text-[13px] font-medium text-ink transition-colors hover:border-primary/50 hover:text-primary"
            >
              Cancel
            </button>
          </span>
        </div>
      )}

      {notice && !confirm && (
        <p aria-live="polite" className="m-0 mt-3 text-[13px] leading-relaxed text-ink-muted-80">
          {notice}
        </p>
      )}

      <div className="mt-5 grid gap-5 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <label htmlFor="java-playground-input" className="mb-2 block text-sm font-semibold text-ink">
            Input for Scanner <span className="font-normal text-ink-muted-48">(optional)</span>
          </label>
          <textarea
            id="java-playground-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder="Type lines your program reads with Scanner..."
            className="min-h-[96px] w-full resize-y rounded-xl border border-hairline bg-canvas-parchment/60 p-3 font-mono text-[13px] leading-relaxed text-ink outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <button
          type="button"
          onClick={() => void handleRun()}
          disabled={running || !engineReady}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 md:mt-7"
        >
          {running || !engineReady ? (
            <LatticeLoader status="working" size={18} />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          {running ? 'Running...' : engineReady ? 'Run code' : 'Loading engine...'}
        </button>
      </div>

      {running && (
        <div className="mt-5">
          <EngineLoading progress={progress} compact />
        </div>
      )}

      {result && (
        <div className="mt-6" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            <LatticeLoader status={result.ok && !result.timedOut ? 'done' : 'error'} size={20} />
            <h3 className="m-0 text-base font-semibold text-ink">
              {result.timedOut ? 'Run stopped' : result.ok ? 'Output' : 'No output'}
            </h3>
            {metaParts.length > 0 && (
              <span className="text-xs text-ink-muted-48">{metaParts.join(' · ')}</span>
            )}
          </div>

          {result.stdout ? (
            <pre className="mt-3 max-h-[320px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-hairline bg-canvas-parchment/70 p-4 font-mono text-[13px] leading-relaxed text-ink">
              {truncateForDisplay(result.stdout)}
            </pre>
          ) : (
            <p className="m-0 mt-2 text-sm text-ink-muted-80">
              Your program printed nothing. Check the code or the error below.
            </p>
          )}

          {(result.error || result.stderr) && (
            <div className="mt-4">
              <h4 className="m-0 text-sm font-semibold text-ink">
                {result.ok ? 'Program stderr' : 'Compile / run error'}
              </h4>
              <pre className="mt-2 max-h-[260px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-red-200 bg-red-50 p-4 font-mono text-[13px] leading-relaxed text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
                {truncateForDisplay(result.error || result.stderr)}
              </pre>
            </div>
          )}
        </div>
      )}

      <p className="m-0 mt-5 text-xs leading-relaxed text-ink-muted-48">
        Tip: after the first load, the engine stays ready in this tab, so repeat runs only pay the
        compile + generate step. Reloading the page downloads the engine again unless your browser
        cache serves it.
      </p>
    </section>
  );
}
