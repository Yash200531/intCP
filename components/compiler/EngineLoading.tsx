import { Loader2 } from 'lucide-react';
import type { JavaProgress } from '@/lib/javaRunner';

function stageLabel(progress: JavaProgress | null): { title: string; detail: string } {
  if (!progress) {
    return {
      title: 'Loading the Java engine',
      detail: 'Downloading about 7.9 MB once. After that it stays cached in your browser, so later runs feel instant.',
    };
  }
  const stage = `${progress.stage} ${progress.detail}`.toLowerCase();
  if (stage.includes('ready') || stage.includes('done')) {
    return { title: 'Java engine ready', detail: 'Running entirely in your browser now.' };
  }
  if (stage.includes('compile') || stage.includes('javac')) {
    return { title: 'Compiling your code', detail: progress.detail || 'javac is running inside an isolated browser worker.' };
  }
  if (stage.includes('generate') || stage.includes('wasm') || stage.includes('teavm')) {
    return { title: 'Generating browser code', detail: progress.detail || 'Turning your compiled classes into WebAssembly.' };
  }
  if (stage.includes('run') || stage.includes('execut')) {
    return { title: 'Running your program', detail: progress.detail || 'Your code is executing in the worker.' };
  }
  return {
    title: 'Loading the Java engine',
    detail: progress.detail || 'Downloading about 7.9 MB once. After that it stays cached in your browser.',
  };
}

export default function EngineLoading({
  progress,
  compact = false,
}: {
  progress?: JavaProgress | null;
  compact?: boolean;
}) {
  const { title, detail } = stageLabel(progress ?? null);
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-start gap-3 rounded-xl border border-hairline bg-canvas-parchment/70 ${compact ? 'p-3' : 'p-4'}`}
    >
      <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="m-0 text-sm font-semibold text-ink">{title}</p>
        <p className="m-0 mt-1 text-sm leading-relaxed text-ink-muted-80">{detail}</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-hairline" aria-hidden="true">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-primary" />
        </div>
        <p className="m-0 mt-2 text-xs leading-relaxed text-ink-muted-48">
          Everything runs in your browser in an isolated worker. Nothing is uploaded to a server.
        </p>
      </div>
    </div>
  );
}
