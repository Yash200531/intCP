/**
 * Client-side Java runner backed by the self-hosted @live-codes/java-wasm
 * engine (javac + TeaVM compiled to WebAssembly, running in a Web Worker).
 *
 * Security model:
 * - Student code is compiled and executed only inside a dedicated Web Worker
 *   created by the vendored engine bundle. It never runs on the main thread
 *   and never touches the DOM.
 * - `persistFiles` stays false, so every run gets a fresh in-memory file
 *   system and nothing is stored in IndexedDB/localStorage.
 * - A run gets a hard wall-clock timeout. When it expires the worker is
 *   terminated and the runtime is recreated on the next run, so an infinite
 *   loop can freeze only its own worker, briefly.
 * - Source and stdin are size-capped before they reach the engine, and
 *   callers render stdout as plain text only.
 */

export interface JavaRunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  error: string;
  exitCode: number;
  compileMs?: number;
  generateMs?: number;
  runMs?: number;
  timedOut?: boolean;
}

export interface JavaProgress {
  stage: string;
  detail: string;
}

interface EngineRunResult {
  ok: boolean;
  output?: string;
  stdout?: string;
  stderr?: string;
  error?: string;
  exitCode?: number;
  compileMs?: number;
  generateMs?: number;
  runMs?: number;
}

interface JavaRuntimeInternal {
  run(
    source: string,
    options?: { input?: string; mainClass?: string },
  ): Promise<EngineRunResult>;
  on(event: 'progress', listener: (progress: JavaProgress) => void): () => void;
  destroy(): void;
}

interface JavaWasmGlobal {
  createRuntime: (options?: {
    baseUrl?: string;
    workerUrl?: string;
    teavmBaseUrl?: string;
    onProgress?: (progress: JavaProgress) => void;
    persistFiles?: boolean;
    platform?: 'posix' | 'windows';
  }) => Promise<JavaRuntimeInternal>;
}

declare global {
  interface Window {
    JavaWasm?: JavaWasmGlobal;
  }
}

export const JAVA_ENGINE_SCRIPT_URL = '/java-wasm/java-wasm.iife.js';
export const JAVA_RUN_TIMEOUT_MS = 20000;
const MAX_SOURCE_CHARS = 64000;
const MAX_INPUT_CHARS = 32000;

let scriptPromise: Promise<void> | null = null;
let runtimePromise: Promise<JavaRuntimeInternal> | null = null;
let runtimeInstance: JavaRuntimeInternal | null = null;

function loadEngineScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Java engine is only available in the browser.'));
  }
  if (window.JavaWasm) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = JAVA_ENGINE_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (window.JavaWasm) resolve();
      else reject(new Error('Java engine script loaded but did not expose JavaWasm.'));
    };
    script.onerror = () => reject(new Error('Could not download the Java engine. Check your connection and try again.'));
    document.head.appendChild(script);
  });
  // A failed download must not cache its rejection forever: clear the stored
  // promise so the next retry (or Run) attempts the download again.
  scriptPromise.catch(() => {
    scriptPromise = null;
  });
  return scriptPromise;
}

export async function ensureJavaRuntime(
  onProgress?: (progress: JavaProgress) => void,
): Promise<JavaRuntimeInternal> {
  if (runtimeInstance) {
    if (onProgress) {
      onProgress({ stage: 'ready', detail: 'Java engine ready in your browser.' });
      try {
        runtimeInstance.on('progress', onProgress);
      } catch {
        // Progress forwarding is best-effort only.
      }
    }
    return runtimeInstance;
  }

  if (!runtimePromise) {
    runtimePromise = (async () => {
      await loadEngineScript();
      const api = window.JavaWasm;
      if (!api) throw new Error('Java engine is unavailable in this browser.');
      onProgress?.({ stage: 'init', detail: 'Starting the Java engine in an isolated worker...' });
      const runtime = await api.createRuntime({
        baseUrl: '/java-wasm/',
        workerUrl: '/java-wasm/worker-java.js',
        teavmBaseUrl: '/java-wasm/teavm/',
        persistFiles: false,
        onProgress: (progress) => onProgress?.(progress),
      });
      runtimeInstance = runtime;
      return runtime;
    })();
  }

  try {
    return await runtimePromise;
  } catch (error) {
    runtimePromise = null;
    runtimeInstance = null;
    throw error;
  }
}

function destroyRuntime(): void {
  try {
    runtimeInstance?.destroy();
  } catch {
    // The worker may already be gone after a timeout.
  }
  runtimeInstance = null;
  runtimePromise = null;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

export async function runJava(
  source: string,
  input = '',
  onProgress?: (progress: JavaProgress) => void,
): Promise<JavaRunResult> {
  if (source.length > MAX_SOURCE_CHARS) {
    return {
      ok: false,
      stdout: '',
      stderr: '',
      error: `Code is too large (${source.length} characters). Please keep it under ${MAX_SOURCE_CHARS} characters.`,
      exitCode: -1,
    };
  }
  if (input.length > MAX_INPUT_CHARS) {
    return {
      ok: false,
      stdout: '',
      stderr: '',
      error: `Input is too large (${input.length} characters). Please keep it under ${MAX_INPUT_CHARS} characters.`,
      exitCode: -1,
    };
  }

  let runtime: JavaRuntimeInternal;
  try {
    runtime = await ensureJavaRuntime(onProgress);
  } catch (error) {
    return { ok: false, stdout: '', stderr: '', error: errorMessage(error), exitCode: -1 };
  }

  let unsubscribe: (() => void) | null = null;
  if (onProgress) {
    try {
      unsubscribe = runtime.on('progress', onProgress);
    } catch {
      unsubscribe = null;
    }
  }

  onProgress?.({ stage: 'compile', detail: 'Compiling your Java code...' });

  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const runPromise = runtime.run(source, { input }).catch((error: unknown) => {
    throw error instanceof Error ? error : new Error(errorMessage(error));
  });

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timeoutId = setTimeout(() => {
      destroyRuntime();
      reject(new Error('__JAVA_TIMEOUT__'));
    }, JAVA_RUN_TIMEOUT_MS);
  });

  try {
    const result = await Promise.race([runPromise, timeoutPromise]);
    onProgress?.({ stage: 'done', detail: 'Finished.' });
    return {
      ok: Boolean(result.ok),
      stdout: result.stdout ?? result.output ?? '',
      stderr: result.stderr ?? '',
      error: result.error ?? '',
      exitCode: typeof result.exitCode === 'number' ? result.exitCode : result.ok ? 0 : 1,
      compileMs: result.compileMs,
      generateMs: result.generateMs,
      runMs: result.runMs,
    };
  } catch (error) {
    const message = errorMessage(error);
    if (message === '__JAVA_TIMEOUT__') {
      return {
        ok: false,
        stdout: '',
        stderr: '',
        error: `Stopped after ${Math.round(JAVA_RUN_TIMEOUT_MS / 1000)} seconds. Your code may be stuck in an infinite loop; the worker was terminated and the next run will start fresh.`,
        exitCode: -1,
        timedOut: true,
      };
    }
    return { ok: false, stdout: '', stderr: '', error: message, exitCode: -1 };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    try {
      unsubscribe?.();
    } catch {
      // Ignore stale subscriptions after a destroyed worker.
    }
  }
}

export function truncateForDisplay(text: string, maxChars = 20000): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n...output truncated for display (${text.length} characters total)`;
}
