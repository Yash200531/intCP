'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AlignLeft,
  Check,
  Copy,
  Eraser,
  FileCode2,
  RotateCcw,
  Search,
  Settings,
  Trash2,
  Undo2,
  Wrench,
  X,
} from 'lucide-react';
import { fixJavaCode, formatJavaCode } from '@/lib/editorTools';
import {
  searchPlaygroundTemplates,
  type PlaygroundTemplate,
} from '@/lib/playgroundTemplates';
import EngineLoading from '@/components/compiler/EngineLoading';
import LatticeLoader from '@/components/reactbits/LatticeLoader';
import CallChip, { formatCallChipElapsed } from '@/components/reactbits/CallChip';
import GhostComposer from '@/components/support/GhostComposer';
import SlingButton from '@/components/support/SlingButton';
import {
  ensureJavaRuntime,
  runJava,
  truncateForDisplay,
  type JavaProgress,
  type JavaRunResult,
} from '@/lib/javaRunner';
import { useSession } from '@/components/auth/useSession';
import {
  parseYoursOpen,
  publishYoursOpen,
  readPlaygroundDraft,
  savePlaygroundDraft,
  savePlaygroundResult,
  yoursOpenKey,
  yoursSyncChannel,
  type YoursSyncMessage,
} from '@/lib/yoursPlaygroundSync';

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

type EditorThemeName = 'light' | 'dark';
type PaneTab = 'input' | 'output' | 'error';

const LINE_HEIGHT = 1.6;
const FONT_SIZE_OPTIONS = [12, 14, 16, 18];

// The highlight <pre> and the transparent <textarea> stacked on top of it
// must use pixel-identical font metrics, or the caret (drawn by the
// textarea) drifts away from the visible glyphs as a line gets longer.
// Site globals would otherwise split them: `pre code` pins the visible
// layer to 13.5px while the textarea uses the chosen editor size, and
// body letter-spacing reaches the <pre> but not form controls. Both
// layers therefore set the same family, weight and letter-spacing inline.
const EDITOR_MONO_FONT =
  "var(--font-fragment, 'Fragment Mono'), 'SF Mono', Menlo, Consolas, monospace";

// Auto-closing pairs for the code editor: typing an opener inserts its
// matching closer with the caret between them, typing that closer steps
// over it, and Backspace between an empty pair removes both. Enter
// inside an empty pair expands it onto three lines. `<` is deliberately
// not a pair: in Java it is just as often the less-than operator.
const INDENT_UNIT = '    ';
const AUTO_CLOSE_PAIRS: Record<string, string> = {
  '{': '}',
  '(': ')',
  '[': ']',
  '"': '"',
  "'": "'",
};
const AUTO_CLOSE_QUOTES = new Set(['"', "'"]);
const CLOSING_PAIR_CHARS = new Set(Object.values(AUTO_CLOSE_PAIRS));

type EditorEdit = { value: string; selectionStart: number; selectionEnd: number };

function buildAutoCloseEdit(value: string, start: number, end: number, key: string): EditorEdit | null {
  const close = AUTO_CLOSE_PAIRS[key];
  if (!close) return null;
  if (start !== end) {
    // Wrap the selection in the pair; caret lands just before the closer.
    const selected = value.slice(start, end);
    const caret = start + 1 + selected.length;
    return {
      value: value.slice(0, start) + key + selected + close + value.slice(end),
      selectionStart: caret,
      selectionEnd: caret,
    };
  }
  const prev = start > 0 ? value[start - 1] : '';
  // An apostrophe after a word (don't) or an escaped quote stays a single
  // typed character instead of becoming an empty pair.
  if (AUTO_CLOSE_QUOTES.has(key) && (/[\w$]/.test(prev) || prev === '\\')) return null;
  return {
    value: value.slice(0, start) + key + close + value.slice(start),
    selectionStart: start + 1,
    selectionEnd: start + 1,
  };
}

function buildPairBackspaceEdit(value: string, caret: number): EditorEdit | null {
  const prev = caret > 0 ? value[caret - 1] : '';
  const next = value[caret] ?? '';
  if (!prev || AUTO_CLOSE_PAIRS[prev] !== next) return null;
  return {
    value: value.slice(0, caret - 1) + value.slice(caret + 1),
    selectionStart: caret - 1,
    selectionEnd: caret - 1,
  };
}

function dedentIndent(indent: string): string {
  if (indent.endsWith('\t')) return indent.slice(0, -1);
  const trailingSpaces = indent.match(/ *$/)?.[0].length ?? 0;
  return indent.slice(0, indent.length - Math.min(INDENT_UNIT.length, trailingSpaces));
}

function buildEnterEdit(value: string, start: number, end: number): EditorEdit {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  const prefix = value.slice(lineStart, start);
  const indent = prefix.match(/^[ \t]*/)?.[0] ?? '';
  const prev = start > 0 ? value[start - 1] : '';
  const next = value[start] ?? '';

  // Enter between an empty bracket pair, e.g. {|} : the opener stays on its line,
  // the caret moves to a fresh indented middle line, and the closer drops
  // to its own line at the original indent.
  if (start === end && (prev === '{' || prev === '(' || prev === '[') && AUTO_CLOSE_PAIRS[prev] === next) {
    const insert = `\n${indent}${INDENT_UNIT}\n${indent}`;
    const caret = start + 1 + indent.length + INDENT_UNIT.length;
    return {
      value: value.slice(0, start) + insert + value.slice(end),
      selectionStart: caret,
      selectionEnd: caret,
    };
  }

  const lineEndIdx = value.indexOf('\n', end);
  const suffix = value.slice(end, lineEndIdx === -1 ? value.length : lineEndIdx);
  let newIndent = indent;
  if (/^[)\]}]/.test(suffix.trimStart())) {
    newIndent = dedentIndent(indent);
  } else if (/[{([]$/.test(prefix.trimEnd())) {
    newIndent = indent + INDENT_UNIT;
  }
  const insert = `\n${newIndent}`;
  const caret = start + insert.length;
  return {
    value: value.slice(0, start) + insert + value.slice(end),
    selectionStart: caret,
    selectionEnd: caret,
  };
}

function leadingIndentRemoved(line: string): number {
  if (line.startsWith('\t')) return 1;
  const spaces = line.match(/^ */)?.[0].length ?? 0;
  return Math.min(INDENT_UNIT.length, spaces);
}

function buildTabEdit(value: string, start: number, end: number, outdent: boolean): EditorEdit | null {
  if (start === end && !outdent) {
    const caret = start + INDENT_UNIT.length;
    return {
      value: value.slice(0, start) + INDENT_UNIT + value.slice(start),
      selectionStart: caret,
      selectionEnd: caret,
    };
  }
  const firstLineStart = value.lastIndexOf('\n', start - 1) + 1;
  if (start === end) {
    const lineEndIdx = value.indexOf('\n', start);
    const line = value.slice(firstLineStart, lineEndIdx === -1 ? value.length : lineEndIdx);
    const removed = leadingIndentRemoved(line);
    if (removed === 0) return null;
    const caret = Math.max(firstLineStart, start - removed);
    return {
      value: value.slice(0, firstLineStart) + value.slice(firstLineStart + removed),
      selectionStart: caret,
      selectionEnd: caret,
    };
  }
  const effectiveEnd = end > start && value[end - 1] === '\n' ? end - 1 : end;
  const lastLineStart = value.lastIndexOf('\n', effectiveEnd - 1) + 1;
  const lastLineEndIdx = value.indexOf('\n', lastLineStart);
  const touchedEnd = lastLineEndIdx === -1 ? value.length : lastLineEndIdx;
  const lines = value.slice(firstLineStart, touchedEnd).split('\n');
  let firstDelta = 0;
  let totalDelta = 0;
  const nextLines = lines.map((line, index) => {
    let delta = 0;
    let nextLine = line;
    if (outdent) {
      const removed = leadingIndentRemoved(line);
      delta = -removed;
      nextLine = line.slice(removed);
    } else {
      delta = INDENT_UNIT.length;
      nextLine = INDENT_UNIT + line;
    }
    if (index === 0) firstDelta = delta;
    totalDelta += delta;
    return nextLine;
  });
  const selectionStart = start === firstLineStart
    ? firstLineStart
    : outdent
      ? Math.max(firstLineStart, start + firstDelta)
      : start + firstDelta;
  const selectionEnd = Math.max(selectionStart, end + totalDelta);
  return {
    value: value.slice(0, firstLineStart) + nextLines.join('\n') + value.slice(touchedEnd),
    selectionStart,
    selectionEnd,
  };
}

const EDITOR_THEMES: Record<
  EditorThemeName,
  { bg: string; gutterBg: string; gutterText: string; text: string; caret: string }
> = {
  light: {
    bg: '#ffffff',
    gutterBg: '#f7f7f5',
    gutterText: '#a39e93',
    text: '#24292f',
    caret: '#c2410c',
  },
  dark: {
    bg: '#0d1117',
    gutterBg: '#151a21',
    gutterText: '#6e7681',
    text: '#e6edf3',
    caret: '#f59a6d',
  },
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

const STARTER_TEMPLATES: PlaygroundTemplate[] = EXAMPLES.map((example) => ({
  kind: 'starter',
  sourceId: `starter-${example.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  title: example.name,
  subtitle: 'Starter example',
  tags: ['starter', 'example'],
  description: '',
  code: example.code,
  input: example.input,
}));

const JAVA_KEYWORDS = new Set([
  'abstract', 'assert', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'default', 'do', 'else', 'enum', 'extends', 'final', 'finally', 'for', 'goto',
  'if', 'implements', 'import', 'instanceof', 'interface', 'native', 'new',
  'package', 'private', 'protected', 'public', 'return', 'static', 'strictfp',
  'super', 'switch', 'synchronized', 'this', 'throw', 'throws', 'transient',
  'try', 'var', 'void', 'volatile', 'while', 'true', 'false', 'null', 'record',
  'sealed', 'permits', 'yield',
]);

/**
 * Small Java highlighter for the editor overlay: comments, strings, char
 * literals, keywords, types and numbers get spans; everything else is plain
 * text. It only ever builds React text nodes from the user's own code, and
 * the visible layer is aria-hidden behind the real textarea.
 */
function highlightJava(code: string, dark: boolean): ReactNode[] {
  const colors = dark
    ? { base: '#e6edf3', keyword: '#79c0ff', string: '#f0b26b', comment: '#7d8590', number: '#f78c6c', type: '#7ee0b8', annotation: '#d2a8ff' }
    : { base: '#24292f', keyword: '#0550ae', string: '#9a3412', comment: '#6e7781', number: '#b45309', type: '#116329', annotation: '#8250df' };
  const nodes: ReactNode[] = [];
  let buffer = '';
  let key = 0;
  const flush = () => {
    if (buffer) {
      nodes.push(buffer);
      buffer = '';
    }
  };
  const push = (text: string, color: string) => {
    flush();
    nodes.push(
      <span key={key++} style={{ color }}>
        {text}
      </span>,
    );
  };

  let i = 0;
  const n = code.length;
  while (i < n) {
    const c = code[i];
    const next = code[i + 1] ?? '';

    if (c === '/' && next === '/') {
      const end = code.indexOf('\n', i);
      const stop = end === -1 ? n : end;
      push(code.slice(i, stop), colors.comment);
      i = stop;
      continue;
    }
    if (c === '/' && next === '*') {
      const end = code.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      push(code.slice(i, stop), colors.comment);
      i = stop;
      continue;
    }
    if (c === '"') {
      if (code.startsWith('"""', i)) {
        const end = code.indexOf('"""', i + 3);
        const stop = end === -1 ? n : end + 3;
        push(code.slice(i, stop), colors.string);
        i = stop;
        continue;
      }
      let j = i + 1;
      while (j < n && code[j] !== '"' && code[j] !== '\n') {
        if (code[j] === '\\') j++;
        j++;
      }
      if (j < n && code[j] === '"') j++;
      push(code.slice(i, j), colors.string);
      i = j;
      continue;
    }
    if (c === "'") {
      let j = i + 1;
      while (j < n && code[j] !== "'" && code[j] !== '\n') {
        if (code[j] === '\\') j++;
        j++;
      }
      if (j < n && code[j] === "'") j++;
      push(code.slice(i, j), colors.string);
      i = j;
      continue;
    }
    if (c === '@' && /[A-Za-z_$]/.test(next)) {
      let j = i + 1;
      while (j < n && /[\w$]/.test(code[j])) j++;
      push(code.slice(i, j), colors.annotation);
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i;
      while (j < n && /[\w$]/.test(code[j])) j++;
      const word = code.slice(i, j);
      if (JAVA_KEYWORDS.has(word)) push(word, colors.keyword);
      else if (/^[A-Z]/.test(word)) push(word, colors.type);
      else buffer += word;
      i = j;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < n && /[0-9a-zA-Z._]/.test(code[j])) j++;
      push(code.slice(i, j), colors.number);
      i = j;
      continue;
    }
    buffer += c;
    i++;
  }
  flush();
  void colors.base;
  return nodes;
}

function GutterNumbers({ count, fontSize, bg, fg }: { count: number; fontSize: number; bg: string; fg: string }) {
  return (
    <div
      className="py-4 pr-2 text-right font-mono select-none"
      style={{ fontSize, lineHeight: `${fontSize * LINE_HEIGHT}px`, color: fg, background: bg }}
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, idx) => (
        <div key={idx}>{idx + 1}</div>
      ))}
    </div>
  );
}

function ReadPane({
  text,
  placeholder,
  fontSize,
  theme,
}: {
  text: string;
  placeholder: string;
  fontSize: number;
  theme: (typeof EDITOR_THEMES)[EditorThemeName];
}) {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const shown = text || placeholder;
  const lineCount = Math.max(1, shown.split('\n').length);
  return (
    <div className="flex h-full min-h-0">
      <div ref={gutterRef} className="w-11 shrink-0 overflow-hidden sm:w-12" aria-hidden="true">
        <GutterNumbers count={lineCount} fontSize={fontSize} bg={theme.gutterBg} fg={theme.gutterText} />
      </div>
      <pre
        ref={preRef}
        onScroll={(event) => {
          if (gutterRef.current) gutterRef.current.scrollTop = event.currentTarget.scrollTop;
        }}
        className="m-0 min-w-0 flex-1 overflow-auto whitespace-pre p-4 font-mono"
        style={{ fontSize, lineHeight: `${fontSize * LINE_HEIGHT}px`, color: text ? theme.text : theme.gutterText, background: theme.bg, border: 'none', margin: 0, padding: '1rem', borderRadius: 0 }}
      >
        {shown}
      </pre>
    </div>
  );
}

function formatMs(value?: number): string | null {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  return `${Math.round(value)} ms`;
}

function kindLabel(kind: PlaygroundTemplate['kind']): string {
  if (kind === 'starter') return 'Starter';
  if (kind === 'runnable') return 'Runnable practice';
  return 'Walkthrough logic';
}

export default function JavaPlayground({
  templates = [],
  syncedSlug: initialSyncedSlug,
  syncScope,
}: {
  templates?: PlaygroundTemplate[];
  /** Problem slug from /yours (?problem=…): imports that walkthrough and
   *  keeps this tab synced with the /yours tab (see lib/yoursPlaygroundSync). */
  syncedSlug?: string;
  /** Server-session user id. Sync runs only while the live client session
   *  is authenticated as this same user; otherwise the playground still
   *  works, just unsynced (no drafts/results read, saved or broadcast). */
  syncScope?: string;
}) {
  const { status: sessionStatus, user: sessionUser } = useSession();
  const effectiveSyncScope =
    syncScope && sessionStatus === 'authenticated' && sessionUser.id === syncScope
      ? syncScope
      : null;
  const effectiveSyncScopeRef = useRef<string | null>(null);
  const [code, setCode] = useState(STARTER_CODE);
  const [input, setInput] = useState(STARTER_INPUT);
  const [engineReady, setEngineReady] = useState(false);
  const [engineFailed, setEngineFailed] = useState<string | null>(null);
  const [progress, setProgress] = useState<JavaProgress | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<JavaRunResult | null>(null);
  const [resultStale, setResultStale] = useState(false);
  const [runChip, setRunChip] = useState<{
    status: 'idle' | 'running' | 'done' | 'error';
    elapsedMs?: number;
    runKey: number;
  }>({ status: 'idle', runKey: 0 });
  const [engineDoneFlash, setEngineDoneFlash] = useState(false);
  const [flash, setFlash] = useState<{
    icon: 'file' | 'edit';
    name: string;
    argument?: string;
    statusLabel: string;
    key: number;
  } | null>(null);
  const [engineLoadMs, setEngineLoadMs] = useState<number | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<PaneTab>('input');
  const initStarted = useRef(false);
  const engineDoneShownRef = useRef(false);
  const engineStartedAtRef = useRef<number | null>(null);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportDraft, setReportDraft] = useState('');
  const [reportDraftKey, setReportDraftKey] = useState<string | null>(null);
  const [reportSuggestions, setReportSuggestions] = useState<string[]>([]);
  const [sentReportKey, setSentReportKey] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLTextAreaElement>(null);
  const pendingCaretRef = useRef<{ start: number; end: number } | null>(null);
  const codeHighlightRef = useRef<HTMLPreElement>(null);
  const codeGutterRef = useRef<HTMLDivElement>(null);
  const inputGutterRef = useRef<HTMLDivElement>(null);

  const [fontSize, setFontSize] = useState(14);
  const [editorTheme, setEditorTheme] = useState<EditorThemeName>('light');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsCloseRef = useRef<HTMLButtonElement>(null);

  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [templateQuery, setTemplateQuery] = useState('');
  const [templateActiveIndex, setTemplateActiveIndex] = useState(0);
  const templateSearchRef = useRef<HTMLInputElement>(null);
  const [syncedSlug, setSyncedSlug] = useState<string | null>(initialSyncedSlug ?? null);
  const syncedSlugRef = useRef<string | null>(initialSyncedSlug ?? null);
  const syncImportStartedRef = useRef(false);

  const theme = EDITOR_THEMES[editorTheme];
  const editorDark = editorTheme === 'dark';
  const codeLineCount = Math.max(1, code.split('\n').length);

  // The site forces >=16px textareas at <=640px to stop iOS focus zoom.
  // Match the visible code layer to that so caret and text never drift.
  const [isNarrow, setIsNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const update = () => setIsNarrow(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  const effectiveFontSize = isNarrow ? 16 : fontSize;
  const lineHeightPx = effectiveFontSize * LINE_HEIGHT;

  const initEngine = useCallback(async () => {
    engineStartedAtRef.current = Date.now();
    setEngineFailed(null);
    setProgress({ stage: 'init', detail: 'Downloading the Java engine (about 7.9 MB, once)...' });
    try {
      await ensureJavaRuntime((p) => setProgress(p));
      if (engineStartedAtRef.current) {
        setEngineLoadMs(Date.now() - engineStartedAtRef.current);
      }
      setEngineReady(true);
      if (!engineDoneShownRef.current) {
        engineDoneShownRef.current = true;
        setEngineDoneFlash(true);
        window.setTimeout(() => setEngineDoneFlash(false), 2800);
      }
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

  function showFlash(icon: 'file' | 'edit', name: string, argument: string | undefined, statusLabel: string) {
    setFlash({ icon, name, argument, statusLabel, key: Date.now() });
    setNotice(null);
  }

  useEffect(() => {
    if (!flash) return;
    const shownKey = flash.key;
    const id = window.setTimeout(
      () => setFlash((prev) => (prev?.key === shownKey ? null : prev)),
      2800,
    );
    return () => window.clearTimeout(id);
  }, [flash]);

  function clearSettledRunChip() {
    setRunChip((prev) =>
      prev.status === 'done' || prev.status === 'error'
        ? { status: 'idle', runKey: prev.runKey }
        : prev,
    );
  }

  useEffect(() => {
    if (!settingsOpen) return;
    settingsCloseRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [settingsOpen]);

  useEffect(() => {
    if (templatesOpen) templateSearchRef.current?.focus();
  }, [templatesOpen]);

  // Edits made from the keydown handler (auto-close pairs, Tab, Enter
  // expansion) restore the caret here right after React writes the new
  // value, before the next keystroke can land.
  useLayoutEffect(() => {
    const pending = pendingCaretRef.current;
    if (!pending) return;
    pendingCaretRef.current = null;
    const ta = codeRef.current;
    if (!ta) return;
    const start = Math.min(pending.start, ta.value.length);
    const end = Math.min(Math.max(pending.end, start), ta.value.length);
    ta.setSelectionRange(start, end);
  }, [code]);

  const allTemplates = useMemo(
    () => [...STARTER_TEMPLATES, ...templates],
    [templates],
  );
  const filteredTemplates = useMemo(
    () => searchPlaygroundTemplates(allTemplates, templateQuery),
    [allTemplates, templateQuery],
  );

  // Synced-with-Yours import: template for the slug, resuming its saved
  // draft when one exists in this browser.
  function importSyncedTemplate(slug: string) {
    const scope = effectiveSyncScopeRef.current;
    if (!scope) return false;
    const template = allTemplates.find((t) => t.kind !== 'starter' && t.sourceId === slug);
    syncedSlugRef.current = template ? slug : null;
    setSyncedSlug(template ? slug : null);
    if (!template) return false;
    const draft = readPlaygroundDraft(scope, slug);
    setUndoStack((stack) => [...stack.slice(-19), code]);
    setCode(draft?.code ?? template.code);
    setInput(draft?.input ?? template.input);
    setResult(null);
    setResultStale(false);
    setConfirm(null);
    setActiveTab((draft?.input ?? template.input) ? 'input' : 'output');
    showFlash('file', 'import', template.title, `Synced ${template.title} from Yours.`);
    return true;
  }
  const importSyncedRef = useRef(importSyncedTemplate);
  useEffect(() => {
    importSyncedRef.current = importSyncedTemplate;
  });
  useEffect(() => {
    effectiveSyncScopeRef.current = effectiveSyncScope;
  });

  useEffect(() => {
    syncedSlugRef.current = syncedSlug;
  }, [syncedSlug]);

  // Initial import for /playground?problem=<slug> from /yours. Waits
  // until the client session resolves to the server-passed scope, so a
  // signed-out or different-account session never imports synced state.
  useEffect(() => {
    if (syncImportStartedRef.current || !initialSyncedSlug || !effectiveSyncScope) return;
    syncImportStartedRef.current = true;
    importSyncedRef.current(initialSyncedSlug);
  }, [initialSyncedSlug, effectiveSyncScope]);

  // Live sync: /yours switching problems switches this tab too, but only
  // within this account's session scope (scoped key + channel + payload).
  useEffect(() => {
    if (!effectiveSyncScope) return;
    const scope = effectiveSyncScope;
    const openKey = yoursOpenKey(scope);
    const channelName = yoursSyncChannel(scope);
    function onStorage(event: StorageEvent) {
      if (!openKey || event.key !== openKey) return;
      const open = parseYoursOpen(event.newValue, scope);
      if (open && open.slug !== syncedSlugRef.current) {
        importSyncedRef.current(open.slug);
      }
    }
    function onChannel(event: MessageEvent<YoursSyncMessage>) {
      if (
        event.data?.type === 'open' &&
        event.data.scope === scope &&
        event.data.slug !== syncedSlugRef.current
      ) {
        importSyncedRef.current(event.data.slug);
      }
    }
    window.addEventListener('storage', onStorage);
    let channel: BroadcastChannel | null = null;
    try {
      if (channelName) {
        channel = new BroadcastChannel(channelName);
        channel.onmessage = onChannel;
      }
    } catch {
      channel = null;
    }
    return () => {
      window.removeEventListener('storage', onStorage);
      channel?.close();
    };
  }, [effectiveSyncScope]);

  // Draft sync (debounced): code/input follow the synced problem's draft
  // key so reopening it here — or flipping back in /yours — resumes here.
  useEffect(() => {
    if (!syncedSlug || !effectiveSyncScope) return;
    const scope = effectiveSyncScope;
    const id = window.setTimeout(() => {
      savePlaygroundDraft(scope, { slug: syncedSlug, code, input, at: Date.now() });
    }, 400);
    return () => window.clearTimeout(id);
  }, [code, input, syncedSlug, effectiveSyncScope]);

  async function handleRun() {
    if (running) return;
    const startedAt = Date.now();
    const runKey = startedAt;
    setRunning(true);
    setRunChip({ status: 'running', runKey });
    setEngineFailed(null);
    setResult(null);
    setResultStale(false);
    setProgress(
      engineReady
        ? { stage: 'compile', detail: 'Compiling your Java code...' }
        : { stage: 'init', detail: 'Loading the Java engine first...' },
    );
    try {
      const runResult = await runJava(code, input, (p) => setProgress(p));
      const succeeded = runResult.ok && !runResult.timedOut;
      setRunChip({
        status: succeeded ? 'done' : 'error',
        elapsedMs: Date.now() - startedAt,
        runKey,
      });
      setResult(runResult);
      setActiveTab(succeeded ? 'output' : 'error');
      const scope = effectiveSyncScopeRef.current;
      if (succeeded && syncedSlugRef.current && scope) {
        const slug = syncedSlugRef.current;
        savePlaygroundResult(scope, {
          slug,
          output: runResult.stdout.slice(0, 20000),
          input,
          elapsedMs: Date.now() - startedAt,
          runAt: Date.now(),
        });
        publishYoursOpen(scope, slug);
        setNotice(`Run saved back to Yours for ${slug}.`);
      }
      if (runResult.timedOut) {
        setEngineReady(false);
        initStarted.current = false;
        void initEngine();
      } else if (runResult.ok || runResult.error) {
        setEngineReady(true);
      }
    } catch {
      setRunChip({ status: 'error', elapsedMs: Date.now() - startedAt, runKey });
      setResult({
        ok: false,
        stdout: '',
        stderr: '',
        error: 'The run could not finish in this browser. Please try again.',
        exitCode: -1,
      });
      setActiveTab('error');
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
    clearSettledRunChip();
    setCode(next);
    setResult(null);
    setResultStale(false);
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
    showFlash('edit', 'Format', 'done', 'Formatted.');
  }

  function handleFix() {
    const { code: fixed, changes } = fixJavaCode(code, { publicClassName: 'Main' });
    if (fixed === code) {
      setNotice('Fix found nothing to change. It tidies imports and the class name only - logic mistakes still need a run to see.');
      return;
    }
    applyCode(fixed, changes.length > 0 ? `Fixed: ${changes.join(' ')}` : 'Fixed imports / class name.');
    showFlash('edit', 'Fix', 'done', 'Fixed imports and class name.');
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
        setActiveTab('input');
        showFlash('edit', 'Reset', 'done', 'Reset to the starter code and input.');
      },
    });
  }

  function handleClean() {
    setResult(null);
    setResultStale(false);
    setInput('');
    setConfirm(null);
    setActiveTab('input');
    setNotice('Output and input cleared. Your code is untouched.');
    showFlash('edit', 'Clean', 'done', 'Output and input cleared. Code untouched.');
  }

  function handleErase() {
    if (code === ERASED_SKELETON) {
      setNotice('Already erased.');
      return;
    }
    guardOverwrite({
      message: 'Erase your code? The editor goes back to an empty Main skeleton (Undo brings your code back).',
      confirmLabel: 'Erase it',
      run: () => {
        applyCode(ERASED_SKELETON, 'Erased to an empty Main skeleton.');
        showFlash('edit', 'Erase', 'done', 'Erased to an empty Main skeleton.');
      },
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
    setResultStale(false);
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

  function applyTemplate(template: PlaygroundTemplate) {
    guardOverwrite({
      message: `Import "${template.title}" into the editor? Your current code will be replaced (Undo brings it back).`,
      confirmLabel: 'Import it',
      run: () => {
        const insertsCode = template.code !== code;
        applyCode(
          template.code,
          template.kind === 'walkthrough'
            ? `Imported ${template.title}. Add your call in Main, then press Run.`
            : `Imported ${template.title}. Press Run.`,
        );
        if (insertsCode) {
          showFlash('file', 'import', template.title, `Imported ${template.title}.`);
        }
        setInput(template.input);
        const nextSynced = template.kind === 'starter' ? null : template.sourceId;
        syncedSlugRef.current = nextSynced;
        setSyncedSlug(nextSynced);
        setTemplatesOpen(false);
        setTemplateQuery('');
        setActiveTab(template.input ? 'input' : 'output');
      },
    });
  }

  const tools: { id: string; label: string; title: string; icon: typeof AlignLeft; onClick: () => void; disabled?: boolean }[] = [
    { id: 'format', label: 'Format', title: 'Format code (reindent, tidy blank lines)', icon: AlignLeft, onClick: handleFormat, disabled: running },
    { id: 'fix', label: 'Fix', title: 'Fix imports and class name', icon: Wrench, onClick: handleFix, disabled: running },
    { id: 'reset', label: 'Reset', title: 'Reset to the starter code and input', icon: RotateCcw, onClick: handleReset, disabled: running },
    { id: 'clean', label: 'Clean', title: 'Clean output and input (keep your code)', icon: Eraser, onClick: handleClean, disabled: running },
    { id: 'erase', label: 'Erase', title: 'Erase your code to an empty Main skeleton', icon: Trash2, onClick: handleErase, disabled: running },
    { id: 'undo', label: 'Undo', title: 'Undo the last editor tool change', icon: Undo2, onClick: handleUndo, disabled: running || undoStack.length === 0 },
    { id: 'copy', label: copied ? 'Copied' : 'Copy', title: 'Copy code', icon: copied ? Check : Copy, onClick: () => void handleCopy(), disabled: running || code.trim().length === 0 },
  ];

  const metaParts = [
    formatMs(result?.compileMs) ? `compile ${formatMs(result?.compileMs)}` : null,
    formatMs(result?.generateMs) ? `generate ${formatMs(result?.generateMs)}` : null,
    formatMs(result?.runMs) ? `run ${formatMs(result?.runMs)}` : null,
  ].filter(Boolean);

  const outputText = result ? truncateForDisplay(result.stdout) : '';
  const errorText = result ? truncateForDisplay(result.error || result.stderr) : '';
  const hasErrorBadge = Boolean(result && (result.error || result.stderr));
  const hasOutputBadge = Boolean(result?.stdout);

  // Failure report (support inbox): shown only for a current failed run
  // (hidden once the code changes, when the result is stale) or an
  // engine-load failure. Nothing renders on successful runs. Sending
  // auto-attaches the ran code, stdin, output/error, timings and
  // browser/device info as the thread failure context (each section
  // clipped below; lib/inbox.ts caps the total at 12000 chars and
  // open threads by source at 2 general + 3 playground = 5 total).
  const currentRunFailed = Boolean(result && !result.ok && !resultStale);
  const failureText =
    engineFailed ??
    (currentRunFailed
      ? result?.error ||
        result?.stderr ||
        (result?.timedOut ? 'Stopped after 20 seconds (timed out).' : 'The run failed.')
      : null);
  const showFailureReport = Boolean(failureText) && !running;
  const failureReportKey = engineFailed ? 'engine' : `run-${runChip.runKey}`;
  const reportSent = sentReportKey === failureReportKey;
  const reportComposerOpen = reportOpen && reportDraftKey === failureReportKey;

  function shortFailureSummary(): string {
    const lines = (failureText ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(' ');
    const clipped = lines.length > 280 ? lines.slice(0, 277) + '...' : lines;
    // Support messages are capped at 75 words, so the summary also
    // stops at 61 words: 61 + the longest prefix (6 words) + the
    // longest suggestion suffix (8 words) still fits the cap.
    const words = clipped.split(/\s+/).filter(Boolean);
    const withinWordBudget = words.length > 61 ? words.slice(0, 61).join(' ') : clipped;
    return withinWordBudget || 'Something went wrong.';
  }

  function openFailureReport() {
    if (reportDraftKey !== failureReportKey) {
      const prefill = engineFailed
        ? `The Java engine could not load: ${shortFailureSummary()}`
        : `Playground run failed: ${shortFailureSummary()}`;
      setReportDraft(prefill);
      setReportSuggestions([
        `${prefill} — the output was blank.`,
        `${prefill} — this happens every time I press Run.`,
        `${prefill}\n\nWhat I expected to happen: `,
      ]);
      setReportDraftKey(failureReportKey);
    }
    setReportOpen(true);
  }

  function clipSection(text: string, max: number): string {
    const trimmed = text.trim();
    if (trimmed.length <= max) return trimmed;
    return trimmed.slice(0, max) + '\n…[truncated]';
  }

  // Auto-attached diagnostics for a failure report: everything support
  // needs to reproduce the failure without asking the user to retype
  // it. Every section is clipped; the server enforces the total cap
  // and the 3-open-reports limit (see lib/inbox.ts).
  function buildFailureContext(): string {
    const nav =
      typeof navigator !== 'undefined'
        ? (navigator as Navigator & {
            userAgentData?: { platform?: string };
            connection?: { effectiveType?: string };
          })
        : null;
    const timingParts = [
      runChip.elapsedMs !== undefined
        ? `total ${formatMs(runChip.elapsedMs) ?? 'unknown'}`
        : null,
      formatMs(result?.compileMs) ? `compile ${formatMs(result?.compileMs)}` : null,
      formatMs(result?.generateMs) ? `generate ${formatMs(result?.generateMs)}` : null,
      formatMs(result?.runMs) ? `run ${formatMs(result?.runMs)}` : null,
      formatMs(engineLoadMs) ? `engine load ${formatMs(engineLoadMs)}` : null,
    ].filter(Boolean);
    const deviceParts = nav
      ? [
          nav.userAgent,
          nav.userAgentData?.platform ? `platform ${nav.userAgentData.platform}` : null,
          nav.platform ? `os ${nav.platform}` : null,
          nav.language ? `language ${nav.language}` : null,
          `viewport ${window.innerWidth}x${window.innerHeight}`,
          `screen ${window.screen.width}x${window.screen.height}`,
          `devicePixelRatio ${window.devicePixelRatio}`,
          `online ${nav.onLine ? 'yes' : 'no'}`,
          `touchPoints ${nav.maxTouchPoints}`,
          nav.connection?.effectiveType ? `connection ${nav.connection.effectiveType}` : null,
        ].filter(Boolean)
      : [];
    const sections: Array<[string, string]> = [
      ['Failure', clipSection(failureText ?? 'The run failed.', 2000)],
      ['Timings', timingParts.join('; ') || 'unknown'],
    ];
    if (result?.timedOut) {
      sections.push(['Timed out', 'yes (stopped by the 20 second limit)']);
    }
    if (result && typeof result.exitCode === 'number') {
      sections.push(['Exit code', String(result.exitCode)]);
    }
    sections.push(
      ['Browser/device', deviceParts.join(' | ') || 'unknown'],
      ['Code', clipSection(code, 6000) || '(empty)'],
      ['Stdin (test input)', clipSection(input, 2000) || '(empty)'],
      ['Output (stdout)', clipSection(result?.stdout ?? '', 2500) || '(empty)'],
    );
    const stderrText = clipSection(result?.stderr ?? '', 2000);
    if (stderrText) sections.push(['Error output (stderr)', stderrText]);
    const header = [
      'Playground failure report',
      `Reported: ${new Date().toISOString()}`,
      `Kind: ${engineFailed ? 'engine load failure' : 'run failure'}`,
      `Page: ${typeof window !== 'undefined' ? window.location.pathname : '/playground'}`,
    ].join('\n');
    return [header, ...sections.map(([label, value]) => `${label}:\n${value}`)].join('\n\n');
  }

  async function sendFailureReport(draft: string) {
    const failureContext = buildFailureContext();
    const res = await fetch('/api/support', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ body: draft, source: 'playground-failure', failureContext }),
    });
    const data = (await res.json().catch(() => null)) as { error?: unknown } | null;
    if (!res.ok) {
      if (res.status === 401) {
        throw new Error('Please sign in first, then send your report again.');
      }
      throw new Error(
        typeof data?.error === 'string'
          ? data.error
          : 'Could not send your report. Your draft is still here.',
      );
    }
    setReportOpen(false);
    setSentReportKey(failureReportKey);
  }

  function syncCodeScroll() {
    const ta = codeRef.current;
    if (!ta) return;
    if (codeHighlightRef.current) {
      codeHighlightRef.current.scrollTop = ta.scrollTop;
      codeHighlightRef.current.scrollLeft = ta.scrollLeft;
    }
    if (codeGutterRef.current) {
      codeGutterRef.current.scrollTop = ta.scrollTop;
    }
  }

  function applyEditorEdit(edit: EditorEdit) {
    pendingCaretRef.current = { start: edit.selectionStart, end: edit.selectionEnd };
    clearSettledRunChip();
    setCode(edit.value);
    setCopied(false);
    if (result) setResultStale(true);
  }

  function handleCodeKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleRun();
      return;
    }
    if (event.key === 'Escape' && templatesOpen) {
      setTemplatesOpen(false);
      return;
    }
    if (event.nativeEvent.isComposing) return;
    // Typing / on an otherwise empty line opens the template picker, the
    // way slash commands work in chat editors. The slash itself is not
    // inserted, so division and comments are never disturbed.
    if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const ta = event.currentTarget;
      const upto = ta.value.slice(0, ta.selectionStart);
      const line = upto.slice(upto.lastIndexOf('\n') + 1);
      if (line.trim() === '') {
        event.preventDefault();
        setTemplateQuery('');
        setTemplateActiveIndex(0);
        setTemplatesOpen(true);
        return;
      }
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const ta = event.currentTarget;
    const value = ta.value;
    const start = ta.selectionStart ?? value.length;
    const end = ta.selectionEnd ?? start;

    if (event.key === 'Tab') {
      event.preventDefault();
      const edit = buildTabEdit(value, start, end, event.shiftKey);
      if (edit) applyEditorEdit(edit);
      return;
    }

    if (event.key === 'Backspace' && start === end) {
      const edit = buildPairBackspaceEdit(value, start);
      if (edit) {
        event.preventDefault();
        applyEditorEdit(edit);
        return;
      }
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      applyEditorEdit(buildEnterEdit(value, start, end));
      return;
    }

    // Typing a closer that is already right there (the auto-inserted
    // one) just steps over it instead of doubling it.
    if (start === end && CLOSING_PAIR_CHARS.has(event.key) && value[start] === event.key) {
      event.preventDefault();
      ta.setSelectionRange(start + 1, start + 1);
      return;
    }

    const pairEdit = buildAutoCloseEdit(value, start, end, event.key);
    if (pairEdit) {
      event.preventDefault();
      applyEditorEdit(pairEdit);
    }
  }

  const tabDefs: { id: PaneTab; label: string; badge: boolean }[] = [
    { id: 'input', label: 'Input', badge: false },
    { id: 'output', label: 'Output', badge: hasOutputBadge },
    { id: 'error', label: 'Error', badge: hasErrorBadge },
  ];

  return (
    <section aria-label="Full-code Java playground">
      {/* Toolbar: templates + engine status on the left, settings + Run on the right. */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { setTemplateActiveIndex(0); setTemplatesOpen((open) => !open); }}
          aria-expanded={templatesOpen}
          className="inline-flex items-center gap-2 rounded-full border border-hairline bg-[var(--surface-pearl)] px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-primary/50 hover:text-primary"
        >
          <FileCode2 className="h-4 w-4" aria-hidden="true" />
          Templates
          <kbd className="hidden rounded border border-hairline px-1.5 py-0.5 font-mono text-[10px] leading-none text-ink-muted-48 sm:inline">/</kbd>
        </button>
        {syncedSlug && effectiveSyncScope && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-[var(--surface-pearl)] px-3 py-1.5 text-xs font-medium text-ink-muted-80" title="Secure session sync: this playground tab follows the problem open in your /yours tab (same signed-in account), and successful runs save back there">
            Synced with Yours · {syncedSlug}
          </span>
        )}
        {/* One reserved status slot: engine load / ready / failed lives here
            (and later import/tool flashes), never stacking extra rows. Its
            basis and min-height are fixed, so chip swaps cannot shift the
            toolbar or overflow narrow screens. */}
        <div
          className="flex min-h-[34px] min-w-0 flex-1 basis-36 items-center"
          aria-live="polite"
          aria-atomic="true"
        >
          {running ? null : flash ? (
            <CallChip
              key={flash.key}
              icon={flash.icon}
              name={flash.name}
              argument={flash.argument}
              status="done"
              showTimer={false}
              statusLabel={flash.statusLabel}
            />
          ) : engineFailed ? (
            <CallChip
              icon="terminal"
              name="java engine"
              argument="failed"
              status="error"
              showTimer={false}
              statusLabel="Java engine failed to load. Activate to try loading again."
              onRetry={() => {
                initStarted.current = false;
                void initEngine();
              }}
            />
          ) : !engineReady ? (
            <CallChip
              icon="terminal"
              name="java engine"
              argument={progress?.detail ?? 'loading'}
              status="running"
              expectedMs={8000}
              statusLabel="Java engine loading."
            />
          ) : engineDoneFlash ? (
            <CallChip
              icon="terminal"
              name="java engine"
              argument="ready"
              status="done"
              timerMs={engineLoadMs}
              statusLabel="Java engine ready."
            />
          ) : null}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Editor settings"
            title="Editor settings"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-[var(--surface-pearl)] text-ink-muted-80 transition-colors hover:border-primary/50 hover:text-primary"
          >
            <Settings className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <CallChip
            key={runChip.runKey}
            icon="terminal"
            name="run"
            argument="Main.java"
            status={runChip.status}
            expectedMs={2500}
            timerMs={runChip.elapsedMs}
            size={40}
            disabled={running}
            ariaLabel={
              runChip.status === 'running'
                ? 'Running…'
                : runChip.status === 'error'
                  ? 'Retry run'
                  : runChip.status === 'done'
                    ? `Run again. Last run finished in ${formatCallChipElapsed(runChip.elapsedMs) ?? ''}`
                    : 'Run'
            }
            onClick={() => void handleRun()}
            onRetry={runChip.status === 'error' ? () => void handleRun() : undefined}
            className="shadow-sm"
            style={{ minWidth: '10.5rem', justifyContent: 'center' }}
          />
        </div>
      </div>

      {((!engineReady && !engineFailed) || running) && (
        <div className="mb-3">
          <EngineLoading progress={progress} compact />
        </div>
      )}

      {engineFailed && (
        <div role="alert" className="mb-3 rounded-xl border border-hairline bg-canvas-parchment/70 p-4">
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

      {confirm && (
        <div role="alert" className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-canvas-parchment/70 p-3">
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

      {notice && !confirm && !flash && (
        <p aria-live="polite" className="m-0 mb-3 text-[13px] leading-relaxed text-ink-muted-80">
          {notice}
        </p>
      )}

      {templatesOpen && (
        <div className="mb-3 rounded-2xl border border-hairline bg-[var(--surface-pearl)] p-3 sm:p-4">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="m-0 text-sm font-semibold text-ink">Import a template</h3>
            <p className="m-0 text-xs text-ink-muted-48">
              Pick one — its Java code lands in the editor. Search by title, tag or problem number.
            </p>
          </div>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted-48" aria-hidden="true" />
            <input
              ref={templateSearchRef}
              type="text"
              value={templateQuery}
              onChange={(event) => { setTemplateQuery(event.target.value); setTemplateActiveIndex(0); }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setTemplatesOpen(false);
                } else if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  setTemplateActiveIndex((idx) => Math.min(idx + 1, Math.max(0, filteredTemplates.length - 1)));
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault();
                  setTemplateActiveIndex((idx) => Math.max(idx - 1, 0));
                } else if (event.key === 'Enter') {
                  event.preventDefault();
                  const chosen = filteredTemplates[templateActiveIndex];
                  if (chosen) applyTemplate(chosen);
                }
              }}
              placeholder="Search templates, e.g. hash map, tree, #1…"
              aria-label="Search templates"
              className="w-full rounded-xl border border-hairline bg-canvas-parchment/60 py-2.5 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="mt-3 max-h-[320px] overflow-y-auto rounded-xl border border-hairline" role="listbox" aria-label="Templates">
            {filteredTemplates.length === 0 ? (
              <p className="m-0 p-4 text-sm text-ink-muted-80">
                No template matches “{templateQuery}”. Try a tag like “array”, “string” or “tree”.
              </p>
            ) : (
              filteredTemplates.map((template, index) => (
                <button
                  key={`${template.kind}-${template.sourceId}`}
                  type="button"
                  role="option"
                  aria-selected={index === templateActiveIndex}
                  onMouseEnter={() => setTemplateActiveIndex(index)}
                  onClick={() => applyTemplate(template)}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                    index === templateActiveIndex
                      ? 'bg-primary/10'
                      : 'bg-transparent hover:bg-canvas-parchment/70'
                  } ${index > 0 ? 'border-t border-hairline' : ''}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{template.title}</span>
                    <span className="block truncate text-xs text-ink-muted-48">{template.subtitle}</span>
                  </span>
                  <span className="shrink-0 rounded-full border border-hairline px-2 py-0.5 text-[11px] font-medium text-ink-muted-80">
                    {kindLabel(template.kind)}
                  </span>
                </button>
              ))
            )}
          </div>

      <p className="m-0 mt-3 text-xs leading-relaxed text-ink-muted-48">
            “Runnable practice” templates print the walkthrough’s expected output as-is. “Walkthrough logic”
            imports that walkthrough’s Java Solution with a Main TODO to hook your call into.
          </p>
        </div>

      )}
  {showFailureReport ? (
reportComposerOpen ? (
  <div className="mt-3 rounded-xl border border-hairline bg-canvas-parchment/60 p-3 sm:p-4">
    <div className="mb-2 flex items-center justify-between gap-3">
      <p className="m-0 text-sm font-semibold text-ink">Report this issue</p>
      <button
        type="button"
        onClick={() => setReportOpen(false)}
        className="shrink-0 rounded text-xs font-medium text-ink-muted-80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        Cancel
      </button>
    </div>
    <GhostComposer
      value={reportDraft}
      onChange={setReportDraft}
      onSend={sendFailureReport}
      suggestions={reportSuggestions}
      placeholder="Describe what happened…"
      ariaLabel="Issue report to intCP support"
      sendLabel="Send report"
      autoFocus
    />
  </div>
) : reportSent ? (
  <div
    role="status"
    className="mt-3 flex items-center gap-2 rounded-xl border border-hairline bg-canvas-parchment/60 px-4 py-3 text-sm text-ink"
  >
    <Check size={16} className="shrink-0 text-emerald-600" aria-hidden="true" />
    <span>Issue sent — we’ll reply in your Yours inbox.</span>
  </div>
) : (
  <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-canvas-parchment/60 px-4 py-3">
    <div className="min-w-0 flex-1">
      <p className="m-0 text-sm font-medium text-ink">Having any issues? Write to us</p>
      <p className="m-0 mt-0.5 text-xs leading-relaxed text-ink-muted-80">
        Tell us what failed — we reply in your Yours inbox, and the admin gets an email notice. Your code, stdin, output and timings are attached automatically so we can reproduce it.
      </p>
    </div>
    <SlingButton
      label="Report issue"
      ariaLabel="Report this issue to intCP support"
      onFire={openFailureReport}
    />
  </div>
)
      ) : null}

      {settingsOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Editor settings">
          <button
            type="button"
            aria-label="Close settings"
            onClick={() => setSettingsOpen(false)}
            className="absolute inset-0 bg-black/45"
          />
          <div className="relative shrink-0 rounded-2xl border border-hairline bg-[var(--surface-pearl)] p-5 shadow-xl" style={{ width: 'min(24rem, calc(100vw - 2rem))' }}>
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-base font-semibold text-ink">Configuration</h3>
              <button
                ref={settingsCloseRef}
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-hairline text-ink-muted-80 transition-colors hover:border-primary/50 hover:text-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="m-0 mt-5 text-sm font-medium text-ink">Editor font size</p>
            <div className="mt-2 flex gap-2" role="radiogroup" aria-label="Editor font size">
              {FONT_SIZE_OPTIONS.map((size) => (
                <button
                  key={size}
                  type="button"
                  role="radio"
                  aria-checked={fontSize === size}
                  onClick={() => setFontSize(size)}
                  className={`flex-1 rounded-lg border px-2 py-2 text-sm transition-colors ${
                    fontSize === size
                      ? 'border-primary bg-primary/10 font-semibold text-primary'
                      : 'border-hairline text-ink-muted-80 hover:border-primary/50 hover:text-ink'
                  }`}
                >
                  {size}px
                </button>
              ))}
            </div>

            <p className="m-0 mt-5 text-sm font-medium text-ink">Theme</p>
            <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Editor theme">
              {(['light', 'dark'] as EditorThemeName[]).map((name) => (
                <button
                  key={name}
                  type="button"
                  role="radio"
                  aria-checked={editorTheme === name}
                  onClick={() => setEditorTheme(name)}
                  className={`overflow-hidden rounded-xl border text-left transition-colors ${
                    editorTheme === name ? 'border-primary ring-2 ring-primary/30' : 'border-hairline hover:border-primary/50'
                  }`}
                >
                  <span
                    className="block space-y-1.5 p-3"
                    style={{ background: EDITOR_THEMES[name].bg }}
                    aria-hidden="true"
                  >
                    <span className="block h-2 w-3/4 rounded" style={{ background: name === 'light' ? '#0550ae' : '#79c0ff' }} />
                    <span className="block h-2 w-1/2 rounded" style={{ background: name === 'light' ? '#9a3412' : '#f0b26b' }} />
                    <span className="block h-2 w-2/3 rounded" style={{ background: name === 'light' ? '#d8d8d2' : '#2a323d' }} />
                  </span>
                  <span className="block bg-[var(--surface-pearl)] px-3 py-1.5 text-xs font-medium capitalize text-ink">
                    {name}
                  </span>
                </button>
              ))}
            </div>

            <p className="m-0 mt-4 text-xs leading-relaxed text-ink-muted-48">
              Settings apply to this editor only and reset when you reload the page. On phones (under 640px) the editor uses 16px so focus does not zoom.
            </p>
          </div>
        </div>
      )}

      {/* Editor card: header strip, line-numbered code editor, INPUT/OUTPUT/ERROR panes. */}
      <div className="overflow-hidden rounded-2xl border border-hairline shadow-sm">
        <div
          className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-hairline px-3 py-2 sm:px-4"
          style={{ background: theme.gutterBg }}
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold" style={{ color: theme.text }}>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary text-[11px] font-bold text-white" aria-hidden="true">
              Ja
            </span>
            Java
            <span className="hidden text-xs font-normal sm:inline" style={{ color: theme.gutterText }}>
              runs in your browser · Java 21 APIs
            </span>
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-1" role="toolbar" aria-label="Code editor tools">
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
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ color: theme.text }}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden md:inline">{tool.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex h-[400px] sm:h-[460px]" style={{ background: theme.bg }}>
          <div ref={codeGutterRef} className="w-11 shrink-0 overflow-hidden sm:w-12" aria-hidden="true">
            <GutterNumbers count={codeLineCount} fontSize={effectiveFontSize} bg={theme.gutterBg} fg={theme.gutterText} />
          </div>
          <div className="relative min-w-0 flex-1">
            <pre
              ref={codeHighlightRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre p-4 font-mono"
              style={{ fontSize: effectiveFontSize, lineHeight: `${lineHeightPx}px`, fontFamily: EDITOR_MONO_FONT, fontWeight: 400, letterSpacing: 'normal', color: theme.text, tabSize: 4, background: theme.bg, border: 'none', margin: 0, padding: '1rem', borderRadius: 0, overflow: 'hidden' }}
            >
              {highlightJava(code, editorDark)}
              {code.endsWith('\n') ? ' ' : ''}
            </pre>
            <label htmlFor="java-playground-code" className="sr-only">
              Your Java code
            </label>
            <textarea
              ref={codeRef}
              id="java-playground-code"
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                clearSettledRunChip();
                setCopied(false);
                if (result) setResultStale(true);
              }}
              onScroll={syncCodeScroll}
              onKeyDown={handleCodeKeyDown}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-label="Java code editor. Brackets and quotes auto-close. Type slash on an empty line to import a template. Control Enter to run."
              className="absolute inset-0 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent p-4 font-mono text-transparent caret-[var(--primary)] outline-none selection:bg-primary/30 selection:text-transparent"
              style={{ fontSize: effectiveFontSize, lineHeight: `${lineHeightPx}px`, fontFamily: EDITOR_MONO_FONT, fontWeight: 400, letterSpacing: 'normal', tabSize: 4, padding: '1rem', margin: 0, caretColor: theme.caret, border: 'none' }}
            />
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-x-1 border-y border-hairline px-3 sm:px-4"
          style={{ background: theme.gutterBg }}
          role="tablist"
          aria-label="Playground panes"
        >
          {tabDefs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative inline-flex items-center gap-1.5 px-3 py-2.5 text-[13px] tracking-wide transition-colors ${
                activeTab === tab.id ? 'font-semibold' : 'font-medium hover:opacity-80'
              }`}
              style={{
                color: activeTab === tab.id ? theme.text : theme.gutterText,
                boxShadow: activeTab === tab.id ? 'inset 0 -2px 0 var(--primary)' : 'none',
              }}
            >
              {tab.label.toUpperCase()}
              {tab.badge && (
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: tab.id === 'error' ? '#dc2626' : 'var(--primary)' }}
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
          <span className="ml-auto hidden items-center gap-2 py-1 text-xs sm:inline-flex" style={{ color: theme.gutterText }}>
            {resultStale && <span>Code changed since last run</span>}
            {result && (
              <span className="inline-flex items-center gap-1.5">
                <LatticeLoader status={result.ok && !result.timedOut ? 'done' : 'error'} size={16} />
                {metaParts.join(' · ')}
              </span>
            )}
          </span>
        </div>

        <div className="h-56 sm:h-64" style={{ background: theme.bg }} role="tabpanel" aria-label={`${activeTab} pane`}>
          {activeTab === 'input' && (
            <div className="flex h-full min-h-0">
              <div ref={inputGutterRef} className="w-11 shrink-0 overflow-hidden sm:w-12" aria-hidden="true">
                <GutterNumbers
                  count={Math.max(1, input.split('\n').length)}
                  fontSize={effectiveFontSize}
                  bg={theme.gutterBg}
                  fg={theme.gutterText}
                />
              </div>
              <label htmlFor="java-playground-input" className="sr-only">
                Input for Scanner (optional)
              </label>
              <textarea
                id="java-playground-input"
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);
                  clearSettledRunChip();
                  if (result) setResultStale(true);
                }}
                onScroll={(event) => {
                  if (inputGutterRef.current) inputGutterRef.current.scrollTop = event.currentTarget.scrollTop;
                }}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                placeholder="Type lines your program reads with Scanner…"
                aria-label="Input for Scanner, optional"
                className="h-full min-w-0 flex-1 resize-none overflow-auto whitespace-pre bg-transparent p-4 font-mono outline-none"
                style={{ fontSize: effectiveFontSize, lineHeight: `${lineHeightPx}px`, color: theme.text, caretColor: theme.caret, tabSize: 4, border: 'none' }}
              />
            </div>
          )}
          {activeTab === 'output' && (
            <ReadPane
              text={outputText}
              placeholder={result ? 'Your program printed nothing. Check the code or the Error pane.' : 'Run your code to see output here.'}
              fontSize={effectiveFontSize}
              theme={theme}
            />
          )}
          {activeTab === 'error' && (
            <ReadPane
              text={errorText}
              placeholder={result ? 'No compile or run errors.' : 'Compile and runtime errors appear here.'}
              fontSize={effectiveFontSize}
              theme={theme}
            />
          )}
        </div>
      </div>

      <p className="m-0 mt-3 text-xs leading-relaxed text-ink-muted-48">
        Tip: type <span className="font-mono font-semibold text-ink-muted-80">/</span> on a new line to import a
        walkthrough template, or press <span className="font-mono font-semibold text-ink-muted-80">Ctrl+Enter</span> to
        run. After the first load the engine stays ready in this tab; reloads may download it again unless your
        browser cache serves it. Fix only tidies imports and the class name — it cannot fix logic mistakes.
      </p>
    </section>
  );
}
