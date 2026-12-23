'use client';

/**
 * OperatingSystemDesktop — the Operating System landing page, designed as a
 * small material desktop you step inside:
 *  - a top bar with a live clock and a simulation CPU readout,
 *  - desktop icons + a dock that open/focus/minimise real windows,
 *  - draggable (on larger screens), maximisable windows for the real OS
 *    areas from lib/subjects, plus a working terminal,
 *  - a hand-traceable CPU scheduler simulation (FCFS / SJF / Round Robin)
 *    and a FIFO page-replacement stepper, both deterministic and steppable.
 *
 * Adaptation rules: on phones the windows stack in normal flow (no drag, no
 * hover-only controls, every target >= 44px); under prefers-reduced-motion
 * entrance/pulse animations are off and the scheduler never auto-plays.
 * Topics stay honestly "Planned" — windows present the roadmap, they do not
 * claim finished lessons. Colours are the site tokens only (cool-zinc field,
 * terracotta purely as the accent).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryMedium,
  Cpu,
  FolderOpen,
  Layers,
  ListOrdered,
  Lock,
  Maximize2,
  MemoryStick,
  Minimize2,
  Minus,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  SquareTerminal,
  Wifi,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { Subject } from '@/lib/subjects';
import styles from './OperatingSystemDesktop.module.css';

/* ------------------------------------------------------------------ */
/* App registry                                                        */
/* ------------------------------------------------------------------ */

type AppId = 'kernel' | 'processes' | 'sync' | 'memory' | 'files' | 'roadmap' | 'terminal';

interface OsApp {
  id: AppId;
  title: string;
  tag: string;
  icon: LucideIcon;
  topicIndexes: number[];
  preset: { left: string; top: string; width: number };
}

const APPS: OsApp[] = [
  { id: 'kernel', title: 'Kernel', tag: 'Topic 01', icon: Cpu, topicIndexes: [0], preset: { left: '3%', top: '3%', width: 400 } },
  { id: 'processes', title: 'Processes', tag: 'Topics 02–03', icon: Layers, topicIndexes: [1, 2], preset: { left: '33%', top: '15%', width: 548 } },
  { id: 'sync', title: 'Sync & Deadlock', tag: 'Topics 04–05 · 10', icon: Lock, topicIndexes: [3, 4, 9], preset: { left: '50%', top: '34%', width: 444 } },
  { id: 'memory', title: 'Memory', tag: 'Topics 06–07', icon: MemoryStick, topicIndexes: [5, 6], preset: { left: '5%', top: '38%', width: 468 } },
  { id: 'files', title: 'Files & Disk', tag: 'Topics 08–09', icon: FolderOpen, topicIndexes: [7, 8], preset: { left: '57%', top: '4%', width: 404 } },
  { id: 'roadmap', title: 'Roadmap', tag: 'All 10 topics', icon: ListOrdered, topicIndexes: [], preset: { left: '17%', top: '12%', width: 560 } },
  { id: 'terminal', title: 'Terminal', tag: 'Try: help', icon: SquareTerminal, topicIndexes: [], preset: { left: '38%', top: '36%', width: 484 } },
];

const appById = (id: AppId): OsApp => APPS.find((a) => a.id === id) ?? APPS[0];

/* ------------------------------------------------------------------ */
/* CPU scheduling simulation (deterministic, hand-traceable)           */
/* ------------------------------------------------------------------ */

type Algo = 'FCFS' | 'SJF' | 'RR';
const ALGOS: Algo[] = ['FCFS', 'SJF', 'RR'];
const QUANTUM = 2;

interface Proc {
  id: string;
  arrival: number;
  burst: number;
}

const PROCS: Proc[] = [
  { id: 'P1', arrival: 0, burst: 6 },
  { id: 'P2', arrival: 1, burst: 4 },
  { id: 'P3', arrival: 2, burst: 3 },
  { id: 'P4', arrival: 3, burst: 5 },
];

interface Segment {
  pid: string;
  start: number;
  end: number;
}

function computeSchedule(algo: Algo): Segment[] {
  const segments: Segment[] = [];
  if (algo === 'FCFS') {
    let t = 0;
    const ordered = [...PROCS].sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id));
    for (const p of ordered) {
      const start = Math.max(t, p.arrival);
      segments.push({ pid: p.id, start, end: start + p.burst });
      t = start + p.burst;
    }
    return segments;
  }
  if (algo === 'SJF') {
    const remaining = new Map(PROCS.map((p) => [p.id, p.burst]));
    let t = 0;
    while ([...remaining.values()].some((v) => v > 0)) {
      const ready = PROCS.filter((p) => p.arrival <= t && remaining.get(p.id)! > 0);
      const pool = ready.length
        ? ready
        : PROCS.filter((p) => remaining.get(p.id)! > 0).sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id));
      const next = [...pool].sort(
        (a, b) => remaining.get(a.id)! - remaining.get(b.id)! || a.arrival - b.arrival || a.id.localeCompare(b.id),
      )[0];
      const start = Math.max(t, next.arrival);
      segments.push({ pid: next.id, start, end: start + remaining.get(next.id)! });
      t = start + remaining.get(next.id)!;
      remaining.set(next.id, 0);
    }
    return segments;
  }
  // Round Robin
  const remaining = new Map(PROCS.map((p) => [p.id, p.burst]));
  const byArrival = [...PROCS].sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id));
  const queue: Proc[] = [];
  let t = 0;
  let cursor = 0;
  const enqueueArrivals = () => {
    while (cursor < byArrival.length && byArrival[cursor].arrival <= t) {
      queue.push(byArrival[cursor]);
      cursor += 1;
    }
  };
  enqueueArrivals();
  while (queue.length) {
    const current = queue.shift()!;
    const run = Math.min(QUANTUM, remaining.get(current.id)!);
    segments.push({ pid: current.id, start: t, end: t + run });
    t += run;
    remaining.set(current.id, remaining.get(current.id)! - run);
    enqueueArrivals();
    if (remaining.get(current.id)! > 0) queue.push(current);
    if (!queue.length && cursor < byArrival.length) {
      t = Math.max(t, byArrival[cursor].arrival);
      enqueueArrivals();
    }
  }
  return segments;
}

const TOTAL_TIME = PROCS.reduce((sum, p) => sum + p.burst, 0);

function waitingTimes(segments: Segment[]): Record<string, number> {
  const completion: Record<string, number> = {};
  for (const seg of segments) completion[seg.pid] = seg.end;
  const out: Record<string, number> = {};
  for (const p of PROCS) out[p.id] = completion[p.id] - p.arrival - p.burst;
  return out;
}

/* FIFO page replacement stepper (deterministic) */
const REF_STRING = [7, 0, 1, 2, 0, 3, 7, 4];
interface PageStep { ref: number; frames: (number | null)[]; hit: boolean; faultCount: number; note: string }

const PAGE_STEPS: PageStep[] = (() => {
  const frames: (number | null)[] = [null, null, null];
  let hand = 0;
  let faults = 0;
  return REF_STRING.map((ref) => {
    if (frames.includes(ref)) {
      return { ref, frames: [...frames], hit: true, faultCount: faults, note: `Page ${ref} is already in a frame — hit, no fault.` };
    }
    faults += 1;
    const evicted = frames[hand];
    frames[hand] = ref;
    hand = (hand + 1) % frames.length;
    const note = evicted === null ? `Empty frame takes page ${ref} — page fault.` : `Page fault: page ${ref} replaces ${evicted} (FIFO hand).`;
    return { ref, frames: [...frames], hit: false, faultCount: faults, note };
  });
})();

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

function TopicBlock({ subject, index }: { subject: Subject; index: number }) {
  const topic = subject.topics[index];
  if (!topic) return null;
  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-mono text-xs font-medium text-primary">{String(index + 1).padStart(2, '0')}</span>
        <h4 className="text-sm font-semibold text-ink">{topic.title}</h4>
        <span className="ml-auto rounded border border-hairline bg-canvas-parchment px-1.5 py-0.5 text-[10px] font-medium text-ink-muted-80">Planned</span>
      </div>
      <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted-80">{topic.description}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {topic.keyIdeas.map((idea) => (
          <span key={idea} className="rounded-pill border border-hairline bg-canvas-parchment px-2 py-0.5 text-[11px] text-ink-muted-80">{idea}</span>
        ))}
      </div>
    </div>
  );
}

const ctrlBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-pill px-3.5 text-[13px] font-medium transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2';

/* ------------------------------------------------------------------ */
/* Memory: FIFO paging stepper                                         */
/* ------------------------------------------------------------------ */

function MemoryDemo() {
  const [step, setStep] = useState(-1);
  const current: PageStep | null = step >= 0 ? PAGE_STEPS[step] : null;
  const frames = current ? current.frames : [null, null, null];
  return (
    <div className="rounded-xl border border-hairline bg-canvas-parchment p-3.5">
      <p className="text-[13px] font-semibold text-ink">Paging, stepped by hand — FIFO replacement</p>
      <p className="mt-1 text-xs leading-relaxed text-ink-muted-80">
        3 frames. Reference string: <span className="font-mono">{REF_STRING.join(', ')}</span>. Step through it like you would on paper.
      </p>
      <div className="mt-3 flex items-end gap-2" aria-label={`Frames: ${frames.map((f) => (f === null ? 'empty' : `page ${f}`)).join(', ')}`}>
        {frames.map((frame, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <div className={`flex h-12 w-12 items-center justify-center rounded-lg border font-mono text-base font-semibold ${frame === null ? 'border-dashed border-hairline text-ink-muted-48' : 'border-primary/40 bg-primary/10 text-ink'}`} aria-hidden="true">
              {frame === null ? '·' : frame}
            </div>
            <span className="text-[10px] text-ink-muted-48">frame {i + 1}</span>
          </div>
        ))}
        <div className="ml-auto text-right">
          <p className="text-[10px] uppercase tracking-wide text-ink-muted-48">Page faults</p>
          <p className="font-mono text-xl font-semibold text-ink">{current ? current.faultCount : 0}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Reference string progress">
        {REF_STRING.map((ref, i) => (
          <span key={i} className={`flex h-8 w-8 items-center justify-center rounded-md font-mono text-xs font-medium ${i === step ? (current?.hit ? 'bg-emerald-600 text-white' : 'bg-primary text-white') : i < step ? 'bg-ink/10 text-ink-muted-80' : 'border border-hairline bg-canvas text-ink-muted-48'}`}>{ref}</span>
        ))}
      </div>
      <p className="mt-2.5 min-h-[20px] text-xs leading-relaxed text-ink-muted-80" aria-live="polite">
        {current ? current.note : 'Press Step to load the first reference.'}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={`${ctrlBtn} bg-primary text-white`} disabled={step >= PAGE_STEPS.length - 1} onClick={() => setStep((s) => Math.min(s + 1, PAGE_STEPS.length - 1))}>
          <SkipForward className="h-4 w-4" aria-hidden="true" /> Step reference
        </button>
        <button type="button" className={`${ctrlBtn} border border-hairline bg-canvas text-ink`} onClick={() => setStep(-1)}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Terminal                                                            */
/* ------------------------------------------------------------------ */

interface TermLine { kind: 'cmd' | 'out'; text: string }

function TerminalDemo({ subject, openApp }: { subject: Subject; openApp: (id: AppId) => void }) {
  const [lines, setLines] = useState<TermLine[]>([
    { kind: 'out', text: 'intCP OS terminal — type `help` to see what works here.' },
    { kind: 'out', text: 'This shell is real: try `topics`, `open memory` or `schedule`.' },
  ]);
  const [value, setValue] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const run = (raw: string) => {
    const input = raw.trim();
    const [cmdArg, ...rest] = input.split(/\s+/);
    const arg = rest.join(' ');
    const cmd = (cmdArg || '').toLowerCase();
    const out: string[] = [];
    let clear = false;
    if (!input) return;
    if (cmd === 'help') {
      out.push('Commands: help · topics · open <kernel|processes|sync|memory|files|roadmap> · schedule · date · echo <text> · clear');
    } else if (cmd === 'topics') {
      subject.topics.forEach((t, i) => out.push(`${String(i + 1).padStart(2, '0')}  ${t.title}  [planned]`));
    } else if (cmd === 'open') {
      const target = APPS.find((a) => a.id === arg.toLowerCase() || a.title.toLowerCase() === arg.toLowerCase());
      if (target) { openApp(target.id); out.push(`Opening ${target.title}…`); }
      else out.push(`No app “${arg}”. Try: ${APPS.map((a) => a.id).join(', ')}`);
    } else if (cmd === 'schedule') {
      openApp('processes'); out.push('Opening Processes — the scheduler simulation is in that window. Press Step or Play.');
    } else if (cmd === 'date') {
      out.push(new Date().toLocaleString());
    } else if (cmd === 'echo') {
      out.push(arg);
    } else if (cmd === 'clear') {
      clear = true;
    } else {
      out.push(`Unknown command “${cmdArg}”. Type help.`);
    }
    setLines((prev) => (clear ? [] : [...prev, { kind: 'cmd', text: `$ ${input}` }, ...out.map((text) => ({ kind: 'out' as const, text }))]));
  };

  return (
    <div className="flex flex-col bg-[var(--surface-black)] text-[var(--on-dark)]">
      <div ref={scrollRef} className={`${styles.terminalScroll} max-h-[280px] min-h-[190px] space-y-1 overflow-y-auto p-4 font-mono text-[12.5px] leading-relaxed`} aria-label="Terminal output">
        {lines.map((line, i) => (
          <p key={i} className={line.kind === 'cmd' ? 'text-[var(--primary-on-dark)]' : 'text-[var(--on-dark)]/90'} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{line.text}</p>
        ))}
      </div>
      <form
        className="flex items-center gap-2 border-t border-white/15 px-4 py-2"
        onSubmit={(e) => { e.preventDefault(); run(value); setValue(''); }}
      >
        <span className="font-mono text-sm text-[var(--primary-on-dark)]" aria-hidden="true">$</span>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Terminal command"
          placeholder="help"
          autoComplete="off"
          spellCheck={false}
          className="min-h-[44px] min-w-0 flex-1 bg-transparent font-mono text-sm text-[var(--on-dark)] outline-none placeholder:text-[var(--on-dark)]/40"
        />
        <button type="submit" className={`${ctrlBtn} shrink-0 bg-primary text-white`}>Run</button>
      </form>
      <div className="flex flex-wrap gap-2 px-4 pb-4">
        {['help', 'topics', 'schedule', 'clear'].map((c) => (
          <button key={c} type="button" onClick={() => run(c)} className="inline-flex min-h-[40px] items-center rounded-pill border border-white/25 px-3 font-mono text-xs text-[var(--on-dark)] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary-on-dark)]">
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The desktop                                                         */
/* ------------------------------------------------------------------ */

export default function OperatingSystemDesktop({ subject }: { subject: Subject }) {
  const [open, setOpen] = useState<Record<AppId, boolean>>({ kernel: true, processes: true, sync: false, memory: false, files: false, roadmap: false, terminal: false });
  const [minimized, setMinimized] = useState<Record<AppId, boolean>>({ kernel: false, processes: false, sync: false, memory: false, files: false, roadmap: false, terminal: false });
  const [focused, setFocused] = useState<AppId>('processes');
  const [maximized, setMaximized] = useState<AppId | null>(null);
  const [zMap, setZMap] = useState<Record<AppId, number>>({ kernel: 20, processes: 30, sync: 10, memory: 10, files: 10, roadmap: 10, terminal: 10 });
  const [offsets, setOffsets] = useState<Record<AppId, { x: number; y: number }>>({ kernel: { x: 0, y: 0 }, processes: { x: 0, y: 0 }, sync: { x: 0, y: 0 }, memory: { x: 0, y: 0 }, files: { x: 0, y: 0 }, roadmap: { x: 0, y: 0 }, terminal: { x: 0, y: 0 } });
  const [isDesktop, setIsDesktop] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const zRef = useRef(30);
  const dragRef = useRef<{ id: AppId; startX: number; startY: number; origX: number; origY: number } | null>(null);

  /* Scheduler state (lifted so the top-bar CPU readout stays truthful) */
  const [algo, setAlgo] = useState<Algo>('FCFS');
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const segments = useMemo(() => computeSchedule(algo), [algo]);
  const waits = useMemo(() => waitingTimes(segments), [segments]);
  const runningSeg: Segment | undefined = stepIdx < segments.length ? segments[stepIdx] : undefined;
  const finished = stepIdx >= segments.length;

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => setNow(new Date()), 0);
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    if (finished) {
      const stop = window.setTimeout(() => setPlaying(false), 0);
      return () => window.clearTimeout(stop);
    }
    const id = window.setInterval(() => {
      setStepIdx((s) => {
        if (s + 1 >= segments.length) { setPlaying(false); return segments.length; }
        return s + 1;
      });
    }, 1100);
    return () => window.clearInterval(id);
  }, [playing, finished, segments.length]);

  const resetScheduler = (next?: Algo) => {
    if (next) setAlgo(next);
    setStepIdx(0);
    setPlaying(false);
  };

  const focusApp = (id: AppId) => {
    setFocused(id);
    zRef.current += 1;
    const z = zRef.current;
    setZMap((prev) => ({ ...prev, [id]: z }));
  };

  const openApp = (id: AppId) => {
    setOpen((prev) => ({ ...prev, [id]: true }));
    setMinimized((prev) => ({ ...prev, [id]: false }));
    focusApp(id);
    if (!window.matchMedia('(min-width: 768px)').matches) {
      window.setTimeout(() => {
        document.getElementById(`os-window-${id}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
      }, 60);
    }
  };

  const closeApp = (id: AppId) => {
    setOpen((prev) => ({ ...prev, [id]: false }));
    setMinimized((prev) => ({ ...prev, [id]: false }));
    if (maximized === id) setMaximized(null);
    if (focused === id) {
      const next = APPS.find((a) => a.id !== id && open[a.id] && !minimized[a.id]);
      if (next) setFocused(next.id);
    }
  };

  const toggleDock = (id: AppId) => {
    if (!open[id]) { openApp(id); return; }
    if (minimized[id]) { setMinimized((p) => ({ ...p, [id]: false })); focusApp(id); return; }
    if (focused === id) { setMinimized((p) => ({ ...p, [id]: true })); return; }
    focusApp(id);
  };

  const onHeaderPointerDown = (e: React.PointerEvent, id: AppId) => {
    focusApp(id);
    if (!isDesktop || maximized === id) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragRef.current = { id, startX: e.clientX, startY: e.clientY, origX: offsets[id].x, origY: offsets[id].y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onHeaderPointerMove = (e: React.PointerEvent, id: AppId) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== id) return;
    setOffsets((prev) => ({ ...prev, [id]: { x: drag.origX + (e.clientX - drag.startX), y: drag.origY + (e.clientY - drag.startY) } }));
  };

  const endDrag = (id: AppId) => {
    if (dragRef.current?.id === id) dragRef.current = null;
  };

  const cpuPct = finished ? 8 : runningSeg ? (playing ? 82 : 64) : 14;
  const clockText = now ? now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '--:--:--';
  const dateText = now ? now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : '';

  /* Window bodies ----------------------------------------------- */
  const renderBody = (id: AppId) => {
    const app = appById(id);
    if (id === 'terminal') return <TerminalDemo subject={subject} openApp={openApp} />;
    if (id === 'roadmap') {
      return (
        <ol className="m-0 space-y-3 p-4">
          {subject.topics.map((topic, i) => (
            <li key={topic.title} className="flex gap-3">
              <span className="font-mono text-xs font-medium text-primary">{String(i + 1).padStart(2, '0')}</span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">{topic.title} <span className="ml-1 rounded border border-hairline bg-canvas-parchment px-1.5 py-0.5 align-middle text-[10px] font-medium text-ink-muted-80">Planned</span></p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted-80">{topic.description}</p>
              </div>
            </li>
          ))}
        </ol>
      );
    }
    return (
      <div className="space-y-5 p-4">
        {id === 'kernel' && (
          <>
            <TopicBlock subject={subject} index={0} />
            <div className="flex items-stretch gap-2" aria-label="User mode and kernel mode separated by system calls">
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-hairline bg-canvas-parchment px-2 py-3 text-center">
                <p className="text-[13px] font-semibold text-ink">User mode</p>
                <p className="text-[11px] text-ink-muted-80">your programs</p>
              </div>
              <div className="flex flex-col items-center justify-center text-[10px] font-medium text-primary">
                <span aria-hidden="true">——▶</span><span>system call</span><span aria-hidden="true">◀——</span>
              </div>
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl bg-primary px-2 py-3 text-center text-white">
                <p className="text-[13px] font-semibold">Kernel mode</p>
                <p className="text-[11px] text-white/85">the referee</p>
              </div>
            </div>
            <p className="text-[13px] leading-relaxed text-ink-muted-80">{subject.whyText}</p>
          </>
        )}
        {id === 'processes' && (
          <>
            <TopicBlock subject={subject} index={1} />
            <TopicBlock subject={subject} index={2} />
            <div className="rounded-xl border border-hairline bg-canvas-parchment p-3.5">
              <p className="text-[13px] font-semibold text-ink">Scheduler simulation — {algo}{algo === 'RR' ? ` (quantum ${QUANTUM})` : ''}</p>
              <p className="mt-1 text-xs text-ink-muted-80">P1 burst 6 · P2 burst 4 · P3 burst 3 · P4 burst 5 · arrivals 0, 1, 2, 3. A simulation you can step, not a real machine reading.</p>
              <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Scheduling algorithm">
                {ALGOS.map((a) => (
                  <button key={a} type="button" aria-pressed={algo === a} onClick={() => resetScheduler(a)} className={`${ctrlBtn} min-h-[40px] ${algo === a ? 'bg-primary text-white' : 'border border-hairline bg-canvas text-ink'}`}>{a}</button>
                ))}
              </div>
              <div className={`mt-3 flex ${styles.ganttBlock}`} aria-label={`Gantt chart for ${algo}`}>
                {segments.map((seg, i) => {
                  const done = i < stepIdx;
                  const current = i === stepIdx && !finished;
                  return (
                    <div key={i} style={{ width: `${((seg.end - seg.start) / TOTAL_TIME) * 100}%` }} className={`flex h-11 min-w-0 items-center justify-center overflow-hidden border-y border-r border-hairline font-mono text-xs font-semibold first:rounded-l-lg first:border-l last:rounded-r-lg ${current ? `bg-primary text-white ${styles.runningPulse}` : done ? 'bg-ink text-[var(--on-dark)]' : 'bg-canvas text-ink-muted-48'}`} aria-hidden="true">
                      {seg.pid}
                    </div>
                  );
                })}
              </div>
              <div className="mt-1 flex justify-between font-mono text-[10px] text-ink-muted-48" aria-hidden="true"><span>0</span><span>{TOTAL_TIME}</span></div>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted-80" aria-live="polite">
                {finished ? `Done. ${algo} finishes at t=${TOTAL_TIME}. Average waiting time ${((Object.values(waits).reduce((a, b) => a + b, 0)) / PROCS.length).toFixed(2)}.` : runningSeg ? `Running ${runningSeg.pid} (t=${runningSeg.start}–${runningSeg.end}). Step ${Math.min(stepIdx + 1, segments.length)} of ${segments.length}.` : 'Press Step or Play to start the clock.'}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={`${ctrlBtn} bg-primary text-white`} onClick={() => { if (finished) { setStepIdx(0); setPlaying(true); } else setPlaying((p) => !p); }} aria-label={playing ? 'Pause scheduler' : 'Play scheduler'}>
                  {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />} {playing ? 'Pause' : finished ? 'Replay' : 'Play'}
                </button>
                <button type="button" className={`${ctrlBtn} border border-hairline bg-canvas text-ink`} disabled={finished} onClick={() => { setPlaying(false); setStepIdx((s) => Math.min(s + 1, segments.length)); }}>
                  <SkipForward className="h-4 w-4" aria-hidden="true" /> Step
                </button>
                <button type="button" className={`${ctrlBtn} border border-hairline bg-canvas text-ink`} onClick={() => resetScheduler()}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {PROCS.map((p) => (
                  <div key={p.id} className="rounded-lg bg-canvas px-2.5 py-2 text-center">
                    <p className="font-mono text-xs font-semibold text-ink">{p.id}</p>
                    <p className="text-[10px] leading-tight text-ink-muted-80">wait {waits[p.id]}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
        {id === 'sync' && (
          <>
            <TopicBlock subject={subject} index={3} />
            <TopicBlock subject={subject} index={4} />
            <TopicBlock subject={subject} index={9} />
          </>
        )}
        {id === 'memory' && (
          <>
            <TopicBlock subject={subject} index={5} />
            <TopicBlock subject={subject} index={6} />
            <MemoryDemo />
          </>
        )}
        {id === 'files' && (
          <>
            <TopicBlock subject={subject} index={7} />
            <TopicBlock subject={subject} index={8} />
            <div className="rounded-xl border border-hairline bg-canvas-parchment p-3.5" aria-label="Inode pointing to data blocks">
              <p className="text-[13px] font-semibold text-ink">A file, underneath</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-primary px-3 py-2 font-mono text-xs font-semibold text-white">inode 42</span>
                <span aria-hidden="true" className="text-primary">——▶</span>
                {['block 7', 'block 8', 'block 12'].map((b) => (
                  <span key={b} className="rounded-lg border border-hairline bg-canvas px-3 py-2 font-mono text-xs text-ink">{b}</span>
                ))}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted-80">The directory maps a name to an inode; the inode maps to blocks. Deleting unlinks the name — the blocks wait for reuse.</p>
            </div>
          </>
        )}
        <p className="sr-only">{app.title} window — {app.tag}</p>
      </div>
    );
  };

  return (
    <section aria-label="Operating System desktop — openable app windows for each topic area" className="mt-8">
      <p className="sr-only" aria-live="polite">{`${appById(focused).title} window focused`}</p>
      <div className={`${styles.desktopSurface} overflow-hidden rounded-[24px] border border-hairline`}>
        {/* Top bar */}
        <div className="flex h-[52px] items-center gap-3 border-b border-hairline bg-canvas-parchment/85 px-4">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white" aria-hidden="true"><Cpu className="h-4 w-4" /></span>
            intCP&nbsp;OS
          </span>
          <span className="hidden text-sm text-ink-muted-80 md:inline">Operating System</span>
          <span className="mx-auto hidden rounded-pill border border-hairline bg-canvas px-3 py-1 text-xs font-medium text-ink lg:inline" aria-hidden="true">{appById(focused).title}</span>
          <span className="ml-auto inline-flex items-center gap-2.5 text-ink-muted-80 lg:ml-0">
            <span className="hidden items-center gap-1.5 rounded-pill border border-hairline bg-canvas px-2.5 py-1 font-mono text-[11px] text-ink sm:inline-flex" aria-label={`Simulated CPU ${cpuPct} percent`}>
              CPU {cpuPct}% <span className="text-[9px] uppercase tracking-wide text-ink-muted-48">sim</span>
            </span>
            <Wifi className="hidden h-4 w-4 sm:block" aria-hidden="true" />
            <BatteryMedium className="hidden h-4 w-4 sm:block" aria-hidden="true" />
            <span className="text-right leading-tight">
              <span className="block font-mono text-[13px] font-medium tabular-nums text-ink">{clockText}</span>
              <span className="block text-[10px] text-ink-muted-48">{dateText}</span>
            </span>
          </span>
        </div>

        {/* Desktop icons */}
        <div className="px-4 pt-4">
          <div className="flex flex-wrap items-start gap-x-2 gap-y-3" role="group" aria-label="Desktop apps">
            {APPS.map((app) => {
              const Icon = app.icon;
              const isOpen = open[app.id] && !minimized[app.id];
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => openApp(app.id)}
                  aria-pressed={isOpen}
                  aria-label={`Open ${app.title} window${open[app.id] ? ' (open)' : ''}`}
                  className={`${styles.desktopIconButton} flex min-h-[76px] w-[78px] flex-col items-center gap-1.5 rounded-2xl px-1 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2`}
                >
                  <span className={`${styles.desktopIconTile} flex h-[52px] w-[52px] items-center justify-center rounded-[16px] border shadow-sm ${focused === app.id && isOpen ? 'border-primary bg-primary text-white' : 'border-hairline bg-canvas text-ink'}`} aria-hidden="true">
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="text-center text-[11px] font-medium leading-tight text-ink">{app.title}</span>
                  <span className={`h-1.5 w-1.5 rounded-full ${open[app.id] ? 'bg-primary' : 'bg-transparent'}`} aria-hidden="true" />
                </button>
              );
            })}
            <p className="ml-auto hidden max-w-[220px] pt-1 text-right text-[11px] leading-snug text-ink-muted-48 xl:block">
              Tap an icon or the dock to open a window. On larger screens you can drag title bars.
            </p>
          </div>
        </div>

        {/* Windows area */}
        <div className="relative px-4 pb-2 pt-2 md:min-h-[660px]">
          {APPS.filter((a) => open[a.id] && !minimized[a.id]).length === 0 && (
            <p className="rounded-xl border border-dashed border-hairline bg-canvas/70 px-4 py-8 text-center text-sm text-ink-muted-80 md:absolute md:inset-x-4 md:top-6">
              Desktop is clear. Open an app from the icons above or the dock below.
            </p>
          )}
          {APPS.filter((a) => open[a.id] && !minimized[a.id]).map((app) => {
            const Icon = app.icon;
            const isMax = maximized === app.id;
            const style: React.CSSProperties = isDesktop
              ? isMax
                ? { position: 'absolute', inset: '10px', zIndex: 60 }
                : { position: 'absolute', left: app.preset.left, top: app.preset.top, width: `min(${app.preset.width}px, calc(100% - ${app.preset.left} - 12px))`, zIndex: zMap[app.id], transform: `translate(${offsets[app.id].x}px, ${offsets[app.id].y}px)` }
              : { position: 'relative', zIndex: zMap[app.id] };
            return (
              <div
                key={app.id}
                id={`os-window-${app.id}`}
                data-os-window={app.id}
                style={style}
                className={`${isDesktop ? '' : 'mb-4 w-full'} ${isMax ? 'md:absolute' : ''}`}
                onPointerDown={() => focusApp(app.id)}
              >
                <div className={`${styles.windowFrame} ${styles.windowCard} ${focused === app.id ? styles.windowFocused : ''} flex flex-col ${isMax ? 'h-full max-h-none' : 'md:max-h-[400px]'}`}>
                  <div
                    className="flex min-h-[48px] touch-none select-none items-center gap-2 border-b border-hairline bg-canvas-parchment px-3 py-1.5 md:cursor-grab md:active:cursor-grabbing"
                    onPointerDown={(e) => onHeaderPointerDown(e, app.id)}
                    onPointerMove={(e) => onHeaderPointerMove(e, app.id)}
                    onPointerUp={() => endDrag(app.id)}
                    onPointerCancel={() => endDrag(app.id)}
                    aria-label={`${app.title} title bar${isDesktop && !isMax ? ' — drag to move' : ''}`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-canvas text-ink" aria-hidden="true"><Icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold leading-tight text-ink">{app.title}</span>
                      <span className="block text-[10px] leading-tight text-ink-muted-48">{app.tag} · Planned</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
                      <button type="button" aria-label={`Minimise ${app.title}`} onClick={() => setMinimized((p) => ({ ...p, [app.id]: true }))} className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-transform hover:bg-ink/5 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"><Minus className="h-4 w-4" aria-hidden="true" /></button>
                      <button type="button" aria-label={`${isMax ? 'Restore' : 'Maximise'} ${app.title}`} aria-pressed={isMax} onClick={() => { setMaximized(isMax ? null : app.id); focusApp(app.id); }} className="hidden h-11 w-11 items-center justify-center rounded-full text-ink transition-transform hover:bg-ink/5 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 md:flex">{isMax ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}</button>
                      <button type="button" aria-label={`Close ${app.title}`} onClick={() => closeApp(app.id)} className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-transform hover:bg-primary/10 hover:text-primary active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"><X className="h-4 w-4" aria-hidden="true" /></button>
                    </span>
                  </div>
                  <div className={`${styles.windowBody} min-h-0 flex-1 overflow-y-auto ${id_isTerminal(app.id) ? 'p-0' : ''}`}>{renderBody(app.id)}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dock */}
        <div className="relative z-[70] border-t border-hairline bg-canvas-parchment/90 px-3 py-2">
          <div className="flex gap-1 overflow-x-auto pb-1 sm:justify-center" role="group" aria-label="Dock — tap to open, focus or minimise">
            {APPS.map((app) => {
              const Icon = app.icon;
              const isFocused = open[app.id] && !minimized[app.id] && focused === app.id;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => toggleDock(app.id)}
                  aria-pressed={isFocused}
                  aria-label={`${app.title}${open[app.id] ? minimized[app.id] ? ' window, minimised — restore' : isFocused ? ' window focused — minimise' : ' window open — focus' : ' — open'}`}
                  className={`${styles.dockButton} relative flex min-h-[64px] min-w-[64px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 ${isFocused ? 'bg-primary/15' : 'hover:bg-ink/5'}`}
                >
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${isFocused ? 'border-primary bg-primary text-white' : 'border-hairline bg-canvas text-ink'}`} aria-hidden="true"><Icon className="h-5 w-5" /></span>
                  <span className="max-w-[68px] truncate text-[10px] font-medium leading-tight text-ink">{app.title}</span>
                  <span className={`absolute bottom-1 h-1.5 w-1.5 rounded-full ${open[app.id] ? (minimized[app.id] ? 'bg-ink-muted-48' : 'bg-primary') : 'bg-transparent'}`} aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <p className="pb-1 text-center text-[11px] text-ink-muted-48">Dock: tap opens · tap the focused app again to minimise · drag title bars on larger screens</p>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-muted-48">
        The scheduler and paging widgets above are step-by-step simulations tied to Topics 03, 06 and 07 — the lessons themselves are planned, not published yet.
      </p>
    </section>
  );
}

function id_isTerminal(id: AppId): boolean {
  return id === 'terminal';
}
