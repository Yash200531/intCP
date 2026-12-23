'use client';

/**
 * DbmsPlayground — the DBMS landing, designed as a table engine you query:
 *  - ruled table-paper field with a slow scanline sweeping the rows,
 *  - a live in-memory SQL playground: pick FILTER / JOIN / GROUP BY and the
 *    result table is actually computed from two tiny sample tables,
 *  - an index toggle that changes the "rows examined" story honestly,
 *  - a two-account transaction stepper (begin → debit → credit → commit,
 *    or crash before commit and watch it roll back),
 *  - the 9 planned topics as schema/table cards, each openable in place.
 * Lessons stay honestly "Planned"; the playground is a miniature, not a real DB.
 */

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Database,
  Table2,
  Play,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  Undo2,
} from 'lucide-react';
import type { Subject } from '@/lib/subjects';
import styles from './DbmsPlayground.module.css';

const GITHUB_ISSUES_URL = 'https://github.com/Yash200531/intCP/issues';
const focusClass =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2';
const btn =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-pill px-4 text-sm font-medium transition-transform active:scale-95';

/* ------------------------------------------------------------------ */
/* Sample data + queries (computed for real in the browser)            */
/* ------------------------------------------------------------------ */

interface Student { id: number; name: string; course: string }
interface Enrollment { student_id: number; subject: string }

const STUDENTS: Student[] = [
  { id: 1, name: 'Asha', course: 'CSE' },
  { id: 2, name: 'Ravi', course: 'CSE' },
  { id: 3, name: 'Meera', course: 'ECE' },
  { id: 4, name: 'Yash', course: 'CSE' },
  { id: 5, name: 'Ira', course: 'ME' },
];

const ENROLLMENTS: Enrollment[] = [
  { student_id: 1, subject: 'DBMS' },
  { student_id: 1, subject: 'OS' },
  { student_id: 2, subject: 'DBMS' },
  { student_id: 3, subject: 'Networks' },
  { student_id: 4, subject: 'DBMS' },
  { student_id: 4, subject: 'OS' },
];

type QueryId = 'filter' | 'join' | 'group';

interface QueryResult {
  columns: string[];
  rows: string[][];
  note: string;
  highlightStudents: number[];
}

const QUERIES: { id: QueryId; label: string; sql: string; blurb: string }[] = [
  {
    id: 'filter',
    label: 'Filter',
    sql: "SELECT name FROM students\nWHERE course = 'CSE';",
    blurb: 'Projection + filtering: pick columns, keep only matching rows.',
  },
  {
    id: 'join',
    label: 'Join',
    sql: 'SELECT s.name, e.subject\nFROM students s\nJOIN enrollments e\n  ON e.student_id = s.id;',
    blurb: 'INNER JOIN: match rows across tables on the key both share.',
  },
  {
    id: 'group',
    label: 'Group + count',
    sql: 'SELECT course, COUNT(*)\nFROM students\nGROUP BY course;',
    blurb: 'GROUP BY collapses rows into buckets, then COUNT(*) sizes each bucket.',
  },
];

function runQuery(id: QueryId): QueryResult {
  if (id === 'filter') {
    const matched = STUDENTS.filter((s) => s.course === 'CSE');
    return {
      columns: ['name'],
      rows: matched.map((s) => [s.name]),
      note: `WHERE keeps ${matched.length} of ${STUDENTS.length} rows.`,
      highlightStudents: matched.map((s) => s.id),
    };
  }
  if (id === 'join') {
    const byId = new Map(STUDENTS.map((s) => [s.id, s]));
    const rows: string[][] = [];
    const used = new Set<number>();
    for (const e of ENROLLMENTS) {
      const s = byId.get(e.student_id);
      if (s) {
        rows.push([s.name, e.subject]);
        used.add(s.id);
      }
    }
    return {
      columns: ['name', 'subject'],
      rows,
      note: `${rows.length} matched pairs. Ira has no enrollments, so an INNER JOIN leaves her out.`,
      highlightStudents: [...used],
    };
  }
  const counts = new Map<string, number>();
  for (const s of STUDENTS) counts.set(s.course, (counts.get(s.course) ?? 0) + 1);
  return {
    columns: ['course', 'count(*)'],
    rows: [...counts.entries()].map(([c, n]) => [c, String(n)]),
    note: `${counts.size} groups, one row each. Duplicates are the join trap — not here.`,
    highlightStudents: STUDENTS.map((s) => s.id),
  };
}

/* ------------------------------------------------------------------ */
/* Transaction stepper                                                 */
/* ------------------------------------------------------------------ */

type TxStage = 'idle' | 'begun' | 'applied' | 'committed' | 'rolledback';

const TX_STEPS: { id: TxStage; label: string }[] = [
  { id: 'begun', label: 'BEGIN' },
  { id: 'applied', label: 'Debit + credit' },
  { id: 'committed', label: 'COMMIT' },
];

function txStageIndex(stage: TxStage): number {
  if (stage === 'begun') return 0;
  if (stage === 'applied') return 1;
  if (stage === 'committed') return 2;
  return -1;
}

/* ------------------------------------------------------------------ */

export default function DbmsPlayground({ subject }: { subject: Subject }) {
  const [queryId, setQueryId] = useState<QueryId>('filter');
  const [useIndex, setUseIndex] = useState(false);
  const [activeTopic, setActiveTopic] = useState(1);
  const [txStage, setTxStage] = useState<TxStage>('idle');

  const result = useMemo(() => runQuery(queryId), [queryId]);
  const examined = useIndex
    ? queryId === 'filter'
      ? 'B-tree index on course → reads the 3 matching entries only'
      : 'Index available — the engine can start from matching entries'
    : `No index → full scan of ${STUDENTS.length} student rows`;
  const topic = subject.topics[activeTopic];

  // Transaction balances: tentative changes only become real at COMMIT.
  const tentative = txStage === 'applied';
  const ashaBalance = tentative ? 300 : 500;
  const raviBalance = tentative ? 500 : 300;
  const txIndex = txStageIndex(txStage);

  return (
    <div className="mx-auto max-w-wide px-4 py-10 sm:px-6 sm:py-12">
      {/* ------------------------------------------------ hero */}
      <div className={`relative overflow-hidden rounded-[28px] border border-hairline ${styles.tableField}`}>
        <span aria-hidden="true" className={styles.scanLine} />
        <div className="relative px-5 py-10 sm:px-10 sm:py-14">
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
              <p key={paragraph.slice(0, 32)} className="mt-3 text-[15px] leading-relaxed text-ink-muted-80">
                {paragraph}
              </p>
            ))}
            <div className="mt-6 inline-flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-canvas-parchment px-4 py-3">
              <Database aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
              <p className="m-0 text-sm text-ink-muted-80">
                <span className="font-medium text-ink">Roadmap · lessons not published yet.</span> Below is a working
                miniature engine built around the plan — query it, then try to break a transaction.
              </p>
            </div>
          </header>

          {/* source tables */}
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <SourceTable
              title="students"
              columns={['id · PK', 'name', 'course']}
              rows={STUDENTS.map((s) => [String(s.id), s.name, s.course])}
              highlightRows={result.highlightStudents.map((id) => STUDENTS.findIndex((s) => s.id === id))}
            />
            <SourceTable
              title="enrollments"
              columns={['student_id · FK', 'subject']}
              rows={ENROLLMENTS.map((e) => [String(e.student_id), e.subject])}
              highlightRows={queryId === 'join' ? ENROLLMENTS.map((_, i) => i) : []}
            />
          </div>
          <p className="mt-3 text-xs text-ink-muted-48">
            Highlighted rows are the ones the current query touches. The playground computes every result below from
            these two tables, in your browser.
          </p>
        </div>
      </div>

      {/* ------------------------------------------------ query playground */}
      <section aria-labelledby="playground-heading" className="mt-12">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">Query playground</p>
        <h2 id="playground-heading" className="mt-2 text-xl font-semibold text-ink sm:text-2xl">
          Ask a question, watch the rows move
        </h2>

        <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
          <div className="overflow-hidden rounded-2xl border border-hairline bg-canvas">
            <div className="flex flex-wrap gap-2 border-b border-hairline bg-canvas-parchment p-3" role="group" aria-label="Choose a query">
              {QUERIES.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  aria-pressed={queryId === q.id}
                  onClick={() => setQueryId(q.id)}
                  className={`${btn} ${queryId === q.id ? 'bg-primary text-white' : 'border border-hairline bg-canvas text-ink'} ${focusClass}`}
                >
                  <Play aria-hidden="true" className="h-3.5 w-3.5" />
                  {q.label}
                </button>
              ))}
            </div>
            <pre className={`m-0 overflow-x-auto p-4 font-mono text-[13px] leading-relaxed ${styles.codePre}`} aria-label={`SQL: ${sqlText(queryId)}`}>
              {QUERIES.find((q) => q.id === queryId)?.sql}
            </pre>
            <p className="border-t border-hairline px-4 py-3 text-sm leading-relaxed text-ink-muted-80" aria-live="polite">
              {QUERIES.find((q) => q.id === queryId)?.blurb}
            </p>
            <div className="border-t border-hairline px-4 py-3">
              <button
                type="button"
                aria-pressed={useIndex}
                onClick={() => setUseIndex((v) => !v)}
                className={`${btn} w-full ${useIndex ? 'bg-primary text-white' : 'border border-hairline bg-canvas text-ink'} ${focusClass}`}
              >
                <Table2 aria-hidden="true" className="h-4 w-4" />
                {useIndex ? 'Index ON — B-tree on course' : 'Index OFF — full scan'}
              </button>
              <p className="mt-2.5 text-xs leading-relaxed text-ink-muted-48" aria-live="polite">
                {examined}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-hairline bg-canvas">
            <div className="flex items-center gap-2 border-b border-hairline bg-canvas-parchment px-4 py-2.5">
              <p className="m-0 font-mono text-xs text-ink-muted-80 sm:text-sm">result · {result.rows.length} rows</p>
              <span className="ml-auto rounded-pill border border-hairline bg-canvas px-2.5 py-1 font-mono text-[11px] text-ink-muted-80">
                {useIndex ? 'index lookup' : 'sequential scan'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[320px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-canvas-parchment">
                    {result.columns.map((c) => (
                      <th key={c} scope="col" className="px-4 py-2.5 font-mono text-xs font-medium text-ink-muted-80">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody key={`${queryId}-${useIndex ? 'i' : 's'}`}>
                  {result.rows.map((row, i) => (
                    <tr key={i} className={`border-b border-hairline ${styles.rowIn}`} style={{ animationDelay: `${i * 90}ms` }}>
                      {row.map((cell, j) => (
                        <td key={j} className="px-4 py-2.5 text-ink">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-hairline px-4 py-3 text-sm text-ink-muted-80" aria-live="polite">
              {result.note}
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ transaction stepper */}
      <section aria-labelledby="tx-heading" className="mt-14">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">Transactions &amp; ACID</p>
        <h2 id="tx-heading" className="mt-2 text-xl font-semibold text-ink sm:text-2xl">
          Move ₹200 — then crash halfway
        </h2>
        <p className="mt-2 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          Atomicity, live: a transfer is both changes or neither. Commit makes them real; a crash before
          COMMIT rolls everything back.
        </p>

        <div className="mt-6 overflow-hidden rounded-2xl border border-hairline bg-canvas">
          <div className="grid sm:grid-cols-2">
            <AccountCard name="Asha" balance={ashaBalance} pending={tentative} delta={tentative ? '−₹200 (pending)' : '₹500'} />
            <AccountCard name="Ravi" balance={raviBalance} pending={tentative} delta={tentative ? '+₹200 (pending)' : '₹300'} />
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-hairline px-4 py-3" aria-label="Transaction stages">
            {TX_STEPS.map((s, i) => {
              const done = txIndex >= i;
              const rolled = txStage === 'rolledback';
              return (
                <span
                  key={s.id}
                  className={`${styles.stageChip} rounded-pill border px-3 py-1.5 font-mono text-xs ${
                    done && !rolled
                      ? 'border-primary bg-primary text-white'
                      : rolled
                        ? 'border-hairline bg-canvas-parchment text-ink-muted-48 line-through'
                        : 'border-hairline bg-canvas-parchment text-ink-muted-80'
                  }`}
                >
                  {s.label}
                </span>
              );
            })}
            {txStage === 'rolledback' && (
              <span className="inline-flex items-center gap-1.5 rounded-pill border border-hairline bg-canvas-parchment px-3 py-1.5 text-xs font-medium text-ink">
                <Undo2 aria-hidden="true" className="h-3.5 w-3.5 text-primary" /> Rolled back — nothing changed
              </span>
            )}
            {txStage === 'committed' && (
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-primary px-3 py-1.5 text-xs font-medium text-white">
                <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" /> Committed — durable
              </span>
            )}
            <span className="ml-auto text-xs text-ink-muted-48">total stays ₹800 either way</span>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-hairline px-4 py-4" aria-live="polite">
            {txStage === 'idle' && (
              <button type="button" onClick={() => setTxStage('begun')} className={`${btn} bg-primary text-white ${focusClass}`}>
                BEGIN transfer
              </button>
            )}
            {txStage === 'begun' && (
              <>
                <button type="button" onClick={() => setTxStage('applied')} className={`${btn} bg-primary text-white ${focusClass}`}>
                  Debit Asha, credit Ravi
                </button>
                <button type="button" onClick={() => setTxStage('idle')} className={`${btn} border border-hairline bg-canvas text-ink ${focusClass}`}>
                  Rollback instead
                </button>
              </>
            )}
            {txStage === 'applied' && (
              <>
                <button type="button" onClick={() => setTxStage('committed')} className={`${btn} bg-primary text-white ${focusClass}`}>
                  COMMIT
                </button>
                <button type="button" onClick={() => setTxStage('rolledback')} className={`${btn} border border-hairline bg-canvas text-ink ${focusClass}`}>
                  <TriangleAlert aria-hidden="true" className="h-4 w-4 text-primary" /> Crash before commit
                </button>
              </>
            )}
            {(txStage === 'committed' || txStage === 'rolledback') && (
              <button type="button" onClick={() => setTxStage('idle')} className={`${btn} border border-hairline bg-canvas text-ink ${focusClass}`}>
                <RotateCcw aria-hidden="true" className="h-4 w-4" /> Reset accounts
              </button>
            )}
            <p className="w-full text-xs leading-relaxed text-ink-muted-48">
              {txStage === 'idle' && 'Balances: Asha ₹500 · Ravi ₹300. Begin when ready.'}
              {txStage === 'begun' && 'Transaction open. Nothing has moved yet — the changes below are still tentative.'}
              {txStage === 'applied' && 'Both changes exist only inside the transaction. A crash now must undo both — that is atomicity.'}
              {txStage === 'committed' && 'Committed: Asha ₹300 · Ravi ₹500. Durability means even a crash now cannot undo this.'}
              {txStage === 'rolledback' && 'Crash before COMMIT: the debit and credit were both undone. Asha ₹500 · Ravi ₹300 — exactly as before.'}
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ schema roadmap */}
      <section aria-labelledby="roadmap-heading" className="mt-14">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">Schema roadmap</p>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="roadmap-heading" className="mt-2 text-xl font-semibold text-ink sm:text-2xl">
            Nine tables in the schema
          </h2>
          <p className="text-sm text-ink-muted-48">{subject.topics.length} planned topics · open any table</p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subject.topics.map((t, i) => (
            <button
              key={t.title}
              type="button"
              aria-pressed={activeTopic === i}
              onClick={() => setActiveTopic(i)}
              className={`overflow-hidden rounded-xl border text-left transition-colors ${
                activeTopic === i ? 'border-primary' : 'border-hairline hover:border-primary/50'
              } bg-canvas ${focusClass}`}
            >
              <span className={`flex items-center gap-2 px-3.5 py-2 text-xs font-mono ${activeTopic === i ? 'bg-primary text-white' : 'bg-canvas-parchment text-ink-muted-80'}`}>
                <Table2 aria-hidden="true" className="h-3.5 w-3.5" />
                topic_{String(i + 1).padStart(2, '0')}
                <span className="ml-auto font-sans text-[11px] font-medium opacity-90">Planned</span>
              </span>
              <span className="block px-3.5 py-3">
                <span className="block text-sm font-semibold leading-snug text-ink">{t.title}</span>
                <span className="mt-1.5 block font-mono text-[11px] text-ink-muted-48">{t.keyIdeas.join(' · ')}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-2xl border border-hairline bg-canvas-parchment p-5" aria-live="polite">
          <p className="font-mono text-xs text-primary">topic_{String(activeTopic + 1).padStart(2, '0')} · planned</p>
          <h3 className="mt-1.5 text-base font-semibold text-ink">{topic.title}</h3>
          <p className="mt-2 max-w-[760px] text-sm leading-relaxed text-ink-muted-80">{topic.description}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {topic.keyIdeas.map((idea) => (
              <span key={idea} className="rounded-pill border border-hairline bg-canvas px-2.5 py-1 text-xs text-ink-muted-80">
                {idea}
              </span>
            ))}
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
            While DBMS lessons are being built, the pattern collections stay the place for DSA practice —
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
            Want a table added to the schema, or a query taught earlier?{' '}
            <a href={GITHUB_ISSUES_URL} target="_blank" rel="noopener noreferrer" className={`font-medium text-primary underline-offset-4 hover:underline ${focusClass}`}>
              Suggest it on GitHub ↗
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function sqlText(id: QueryId): string {
  return QUERIES.find((q) => q.id === id)?.sql ?? '';
}

function SourceTable({
  title,
  columns,
  rows,
  highlightRows,
}: {
  title: string;
  columns: string[];
  rows: string[][];
  highlightRows: number[];
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-hairline bg-canvas">
      <p className="m-0 flex items-center gap-2 border-b border-hairline bg-canvas-parchment px-3.5 py-2 font-mono text-xs font-medium text-ink">
        <Table2 aria-hidden="true" className="h-3.5 w-3.5 text-primary" /> {title}
        <span className="ml-auto text-ink-muted-48">{rows.length} rows</span>
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[280px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-hairline">
              {columns.map((c) => (
                <th key={c} scope="col" className="px-3.5 py-2 font-mono text-[11px] font-medium text-ink-muted-48">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={i}
                className={`border-b border-hairline transition-colors duration-300 ${
                  highlightRows.includes(i) ? 'bg-primary/10' : ''
                }`}
              >
                {row.map((cell, j) => (
                  <td key={j} className={`px-3.5 py-2 ${j === 0 ? 'font-mono text-ink-muted-80' : 'text-ink'}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AccountCard({
  name,
  balance,
  pending,
  delta,
}: {
  name: string;
  balance: number;
  pending: boolean;
  delta: string;
}) {
  return (
    <div className={`p-5 ${pending ? 'bg-primary/5' : ''}`}>
      <p className="m-0 font-mono text-xs uppercase tracking-wider text-ink-muted-48">account · {name.toLowerCase()}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight text-ink">
        ₹{balance}
        {pending && <span className="ml-2 align-middle font-sans text-xs font-medium text-primary">tentative</span>}
      </p>
      <p className="mt-1 text-sm text-ink-muted-80">{delta}</p>
    </div>
  );
}
