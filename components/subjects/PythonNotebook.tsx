'use client';

/**
 * PythonNotebook — the Python landing, designed as a notebook you run:
 *  - notebook-paper field (ruled lines, margin rule) with drifting washes
 *    and faint floating code glyphs behind the hero,
 *  - three runnable-feeling cells: run each one and its output appears as
 *    Out[n] while a variable inspector tracks the namespace filling up,
 *  - the loop cell takes a real input (n), so its trace is yours to change,
 *  - the 10 planned topics as a notebook table of contents, openable in place.
 * Honesty: this is a traced miniature — outputs are computed in the browser
 * to mirror the shown code, not a Python interpreter. Lessons stay "Planned".
 */

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Play, RotateCcw, SquareTerminal, NotebookPen } from 'lucide-react';
import type { Subject } from '@/lib/subjects';
import styles from './PythonNotebook.module.css';

const GITHUB_ISSUES_URL = 'https://github.com/Yash200531/intCP/issues';
const focusClass =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2';
const btn =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-pill px-4 text-sm font-medium transition-transform active:scale-95';

/* ------------------------------------------------------------------ */
/* Notebook cells (mirrored computation — see honesty note)            */
/* ------------------------------------------------------------------ */

function clampN(raw: number): number {
  if (!Number.isFinite(raw)) return 5;
  return Math.min(12, Math.max(1, Math.round(raw)));
}

function sumTo(n: number): number {
  let total = 0;
  for (let i = 1; i <= n; i++) total += i;
  return total;
}

interface VarRow { name: string; value: string; type: string }

export default function PythonNotebook({ subject }: { subject: Subject }) {
  const [run, setRun] = useState<Record<1 | 2 | 3, boolean>>({ 1: false, 2: false, 3: false });
  const [nRaw, setNRaw] = useState('5');
  const [activeTopic, setActiveTopic] = useState(3);

  const n = clampN(Number(nRaw));
  const total = useMemo(() => sumTo(n), [n]);
  const topic = subject.topics[activeTopic];

  const vars: VarRow[] = useMemo(() => {
    const rows: VarRow[] = [];
    if (run[1]) {
      rows.push({ name: 'name', value: "'Yash'", type: 'str' });
      rows.push({ name: 'enrolled', value: 'True', type: 'bool' });
      rows.push({ name: 'age', value: '21', type: 'int' });
    }
    if (run[2]) {
      rows.push({ name: 'n', value: String(n), type: 'int' });
      rows.push({ name: 'total', value: String(total), type: 'int' });
    }
    if (run[3]) {
      rows.push({ name: 'words', value: "['os', 'db', 'os', 'cn', 'os']", type: 'list' });
      rows.push({ name: 'counts', value: "{'os': 3, 'db': 1, 'cn': 1}", type: 'dict' });
    }
    return rows;
  }, [run, n, total]);

  const runAll = () => setRun({ 1: true, 2: true, 3: true });
  const resetAll = () => {
    setRun({ 1: false, 2: false, 3: false });
    setNRaw('5');
  };

  return (
    <div className="mx-auto max-w-wide px-4 py-10 sm:px-6 sm:py-12">
      {/* ------------------------------------------------ hero / notebook cover */}
      <div className={`relative overflow-hidden rounded-[28px] border border-hairline bg-canvas ${styles.field}`}>
        <span aria-hidden="true" className={`${styles.wash} ${styles.washA}`} />
        <span aria-hidden="true" className={`${styles.wash} ${styles.washB}`} />
        <span aria-hidden="true" className={styles.glyph} style={{ top: '18%', right: '10%', fontSize: 30 }}>def</span>
        <span aria-hidden="true" className={styles.glyph} style={{ top: '52%', right: '22%', fontSize: 22, animationDelay: '-3s' }}>{'{ }'}</span>
        <span aria-hidden="true" className={styles.glyph} style={{ top: '68%', right: '8%', fontSize: 26, animationDelay: '-6s' }}>{'</>'}</span>

        <div className="relative px-5 py-10 pl-14 sm:px-10 sm:py-14 sm:pl-20">
          <header className="max-w-[720px]">
            <p className="text-sm text-ink-muted-80">
              <Link href="/collections" className={`font-medium text-primary no-underline underline-offset-4 hover:underline ${focusClass}`}>
                ← Collections
              </Link>
            </p>
            <p className="mt-4 font-mono text-sm text-ink-muted-48">{subject.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-5xl">{subject.name}</h1>
            <p className="mt-2 text-[17px] leading-[1.47] text-ink">{subject.tagline}</p>
            {subject.intro.map((paragraph) => (
              <p key={paragraph.slice(0, 32)} className="mt-3 max-w-[680px] text-[15px] leading-relaxed text-ink-muted-80">
                {paragraph}
              </p>
            ))}
            <div className="mt-6 inline-flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-canvas-parchment px-4 py-3">
              <NotebookPen aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
              <p className="m-0 text-sm text-ink-muted-80">
                <span className="font-medium text-ink">Roadmap · lessons not published yet.</span> Below is this
                subject&rsquo;s notebook, open at the first cells — run them before the lessons land.
              </p>
            </div>
          </header>
        </div>
      </div>

      {/* ------------------------------------------------ notebook */}
      <section aria-labelledby="notebook-heading" className="mt-12">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
          <BookOpen aria-hidden="true" className="h-4 w-4 text-primary" /> Scratch notebook
        </p>
        <h2 id="notebook-heading" className="mt-2 text-xl font-semibold text-ink sm:text-2xl">
          Predict, run, compare
        </h2>
        <p className="mt-2 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          Read each cell, guess the output, then run it. Topic 01 is about names binding to objects; topic 02 is
          loops you can trace by hand; topic 04&rsquo;s dict does the counting.
        </p>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {/* cell 1 */}
            <Cell
              index={1}
              ran={run[1]}
              onRun={() => setRun((r) => ({ ...r, 1: true }))}
              code={`name = "Yash"\nenrolled = True\nage = 21`}
              output={run[1] ? 'names bound · nothing printed yet' : undefined}
            />
            {/* cell 2 with real input */}
            <div className={`overflow-hidden rounded-2xl border bg-canvas ${run[2] ? styles.cellRun : 'border-hairline'}`}>
              <div className="flex items-center gap-2 border-b border-hairline bg-canvas-parchment px-4 py-2">
                <span className="font-mono text-xs font-medium text-primary">In [2]</span>
                <button
                  type="button"
                  onClick={() => setRun((r) => ({ ...r, 2: true }))}
                  className={`${btn} ml-auto min-h-[36px] px-3 text-xs ${run[2] ? 'border border-hairline bg-canvas text-ink-muted-80' : 'bg-primary text-white'} ${focusClass}`}
                >
                  <Play aria-hidden="true" className="h-3.5 w-3.5" /> {run[2] ? 'Ran' : 'Run'}
                </button>
              </div>
              <pre className={`m-0 overflow-x-auto p-4 font-mono text-[13px] leading-relaxed ${styles.codePre}`}>{`total = 0\nfor i in range(1, n + 1):\n    total += i\nprint(total)`}</pre>
              <div className="flex flex-wrap items-center gap-3 border-t border-hairline px-4 py-3">
                <label htmlFor="py-n" className="text-sm text-ink-muted-80">
                  n =
                </label>
                <input
                  id="py-n"
                  type="number"
                  min={1}
                  max={12}
                  inputMode="numeric"
                  value={nRaw}
                  onChange={(e) => setNRaw(e.target.value)}
                  className="min-h-[44px] w-20 rounded-lg border border-hairline bg-canvas px-3 font-mono text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                />
                <span className="text-xs text-ink-muted-48">1–12 · the cell re-traces live</span>
              </div>
              {run[2] && (
                <p className={`border-t border-hairline bg-canvas-parchment px-4 py-3 font-mono text-sm text-ink ${styles.outIn}`} aria-live="polite">
                  <span className="mr-2 font-medium text-primary">Out [2]:</span>
                  {total}
                  <span className="mt-1 block font-sans text-xs text-ink-muted-48">
                    trace: {Array.from({ length: n }, (_, i) => i + 1).join(' + ')} = {total}
                  </span>
                </p>
              )}
            </div>
            {/* cell 3 */}
            <Cell
              index={3}
              ran={run[3]}
              onRun={() => setRun((r) => ({ ...r, 3: true }))}
              code={`words = ["os", "db", "os", "cn", "os"]\ncounts = {}\nfor w in words:\n    counts[w] = counts.get(w, 0) + 1\nprint(counts)`}
              output={run[3] ? "{'os': 3, 'db': 1, 'cn': 1}" : undefined}
            />

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={runAll} className={`${btn} bg-primary text-white ${focusClass}`}>
                <Play aria-hidden="true" className="h-4 w-4" /> Run all cells
              </button>
              <button type="button" onClick={resetAll} className={`${btn} border border-hairline bg-canvas text-ink ${focusClass}`}>
                <RotateCcw aria-hidden="true" className="h-4 w-4" /> Restart kernel
              </button>
              <p className="w-full text-xs text-ink-muted-48">
                A traced miniature: outputs are computed in your browser to mirror the shown code — not a Python
                interpreter. The real lessons will run the same way.
              </p>
            </div>
          </div>

          {/* variable inspector */}
          <aside className="overflow-hidden rounded-2xl border border-hairline bg-canvas lg:sticky lg:top-6" aria-label="Variable inspector">
            <p className="m-0 flex items-center gap-2 border-b border-hairline bg-canvas-parchment px-4 py-2.5 font-mono text-xs font-medium text-ink-muted-80">
              <SquareTerminal aria-hidden="true" className="h-4 w-4 text-primary" /> namespace
            </p>
            {vars.length === 0 ? (
              <p className="m-0 px-4 py-5 text-sm leading-relaxed text-ink-muted-80">
                Empty. Run a cell and watch its names appear here — assignment is just a name binding to an object.
              </p>
            ) : (
              <ul className="m-0 divide-y divide-hairline p-0" aria-live="polite">
                {vars.map((v) => (
                  <li key={v.name} className={`flex items-baseline gap-2 px-4 py-2.5 ${styles.outIn}`}>
                    <span className="font-mono text-sm font-medium text-ink">{v.name}</span>
                    <span className="truncate font-mono text-xs text-ink-muted-80">{v.value}</span>
                    <span className="ml-auto shrink-0 rounded border border-hairline bg-canvas-parchment px-1.5 py-0.5 font-mono text-[10px] text-ink-muted-48">
                      {v.type}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      </section>

      {/* ------------------------------------------------ contents */}
      <section aria-labelledby="contents-heading" className="mt-14">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">Table of contents</p>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="contents-heading" className="mt-2 text-xl font-semibold text-ink sm:text-2xl">
            Ten chapters, in order
          </h2>
          <p className="text-sm text-ink-muted-48">{subject.topics.length} planned topics · open any chapter</p>
        </div>

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[1fr_380px]">
          <ol className="m-0 min-w-0 list-none space-y-2">
            {subject.topics.map((t, i) => (
              <li key={t.title} className="min-w-0">
                <button
                  type="button"
                  aria-pressed={activeTopic === i}
                  onClick={() => setActiveTopic(i)}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    activeTopic === i ? 'border-primary bg-canvas-parchment' : 'border-transparent hover:border-hairline hover:bg-canvas'
                  } ${focusClass}`}
                >
                  <span className="w-12 shrink-0 font-mono text-xs text-primary">§{String(i + 1).padStart(2, '0')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{t.title}</span>
                    <span className="block truncate text-xs text-ink-muted-48">{t.keyIdeas.join(' · ')}</span>
                  </span>
                  <span className="ml-auto shrink-0 rounded border border-hairline bg-canvas-parchment px-2 py-0.5 text-[11px] font-medium text-ink-muted-80">
                    Planned
                  </span>
                </button>
              </li>
            ))}
          </ol>

          <div className="min-w-0 rounded-2xl border border-hairline bg-canvas p-5 lg:sticky lg:top-6" aria-live="polite">
            <p className="font-mono text-xs text-primary">§{String(activeTopic + 1).padStart(2, '0')} · planned</p>
            <h3 className="mt-1.5 text-base font-semibold text-ink">{topic.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted-80">{topic.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {topic.keyIdeas.map((idea) => (
                <span key={idea} className="rounded-pill border border-hairline bg-canvas-parchment px-2.5 py-1 text-xs text-ink-muted-80">
                  {idea}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ why / teach */}
      <section aria-labelledby="why-heading" className="mt-14 grid gap-6 lg:grid-cols-2">
        <div className="docs-card p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">Why this subject</p>
          <h2 id="why-heading" className="mt-2 text-xl font-semibold text-ink">
            {subject.whyTitle}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted-80">{subject.whyText}</p>
          <h3 className="mt-5 text-[15px] font-semibold text-ink">By the end of this roadmap, you should be able to</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-[1.8] text-ink-muted-80 marker:text-primary">
            {subject.outcomes.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
        <div className="docs-card p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">How intCP will teach it</p>
          <h2 className="mt-2 text-xl font-semibold text-ink">Same rhythm as the walkthroughs</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted-80">{subject.teachNote}</p>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted-80">
            While Python lessons are being built, the pattern collections stay the place for DSA practice —
            subject pages join from Collections, not the main menu.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/collections" className={`${btn} bg-primary text-white no-underline ${focusClass}`}>
              Back to Collections
            </Link>
            <Link href="/problems" className={`${btn} border border-hairline bg-canvas text-ink no-underline hover:border-primary hover:text-primary ${focusClass}`}>
              Browse walkthroughs
            </Link>
          </div>
          <p className="mt-5 text-sm text-ink-muted-80">
            Want a chapter moved up, or a topic added?{' '}
            <a href={GITHUB_ISSUES_URL} target="_blank" rel="noopener noreferrer" className={`font-medium text-primary underline-offset-4 hover:underline ${focusClass}`}>
              Suggest it on GitHub ↗
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}

function Cell({
  index,
  ran,
  onRun,
  code,
  output,
}: {
  index: number;
  ran: boolean;
  onRun: () => void;
  code: string;
  output?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-2xl border bg-canvas ${ran ? styles.cellRun : 'border-hairline'}`}>
      <div className="flex items-center gap-2 border-b border-hairline bg-canvas-parchment px-4 py-2">
        <span className="font-mono text-xs font-medium text-primary">In [{index}]</span>
        <button
          type="button"
          onClick={onRun}
          aria-label={`Run cell ${index}`}
          className={`${btn} ml-auto min-h-[36px] px-3 text-xs ${ran ? 'border border-hairline bg-canvas text-ink-muted-80' : 'bg-primary text-white'} ${focusClass}`}
        >
          <Play aria-hidden="true" className="h-3.5 w-3.5" /> {ran ? 'Ran' : 'Run'}
        </button>
      </div>
      <pre className={`m-0 overflow-x-auto p-4 font-mono text-[13px] leading-relaxed ${styles.codePre}`}>{code}</pre>
      {output !== undefined && (
        <p className={`border-t border-hairline bg-canvas-parchment px-4 py-3 font-mono text-sm text-ink ${styles.outIn}`} aria-live="polite">
          <span className="mr-2 font-medium text-primary">Out [{index}]:</span>
          {output}
        </p>
      )}
    </div>
  );
}
