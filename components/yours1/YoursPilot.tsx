'use client';

/* /yours (live, also served at the /yours1 alias) — Yours in Yash's warm three-pane
   workspace UI (reference A2520835), desktop-first.
   Left rail: workspace switcher, saved-problem search (filters the
   rail; Enter opens the full problems search), Yours navigation with
   real counts, collections, and the signed-in user's saved problems
   as channel rows. Walkthroughs and each collection expand right in
   the rail — clicking a question under either opens it in the centre
   thread, in this same window. Centre: the selected problem as a message
   thread built from the same lib/problems.ts sections the live
   walkthrough renders. Right: Patterns plus Pinned cards. The
   Playground pin opens the plain playground in a new tab, with no
   problem tracking or save-back.
   Below the shell: the live member card and the support inbox, so
   nothing live /yours does is dropped. Signed-out visitors never
   reach this component (server gate in app/yours/page.tsx, plus the
   AuthGuard pair below). */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Bookmark,
  ChevronDown,
  Clapperboard,
  Code2,
  ExternalLink,
  FileText,
  FolderOpen,
  Hash,
  Inbox,
  LifeBuoy,
  MessagesSquare,
  Play,
  Search,
  Terminal,
  X,
} from 'lucide-react';
import { getManimByProblemSlug, formatManimDuration } from '@/lib/manim';
import { PLAYGROUND_ENTRY_PATH } from '@/lib/playground-entry-path';
import { getProblemBySlug, type ProblemData, type ProblemSection } from '@/lib/problems';
import AuthGuard from '@/components/auth/AuthGuard';
import type { AuthUser } from '@/components/auth/useSession';
import CodeTabs from '@/components/CodeTabs';
import ManimPlayer from '@/components/manim/ManimPlayer';
import MemberCard from '@/components/reactbits/MemberCard';
import SupportInbox from '@/components/support/SupportInbox';
import PilotFooter from '@/components/pilots/PilotFooter';
import PilotPillNav from '@/components/pilots/PilotPillNav';
import PilotHoloBackdrop from '@/components/pilots/PilotHoloBackdrop';
import BranchedMenu, { type BranchedMenuItem } from '@/components/reactbits/BranchedMenu';
import { useThemeShift } from '@/components/pilots/useThemeShift';
import { useSharedTheme } from '@/components/pilots/useSharedTheme';

export interface PilotProblemRow {
  slug: string;
  title: string;
  number: number;
  difficulty: ProblemData['difficulty'];
  tags: string[];
}

export interface PilotCollectionRow {
  id: string;
  name: string;
  tags: string[];
  count: number;
  problems: PilotProblemRow[];
}

interface SavedEntry {
  slug: string;
  savedAt: string;
}

type LoadState = 'loading' | 'ready' | 'error';

const PREVIEW_SLUG = 'target-pair-match';
const APPROACH_DIALOG_SLUG = 'valid-palindrome';
const AVATAR_COLORS = ['#0f766e', '#65a30d', '#b45309', '#0369a1', '#7c3aed', '#be123c', '#a16207'];

/** "# target-pair" style channel label: trim generic trailing words. */
function channelLabel(problem: { slug: string }): string {
  const generic = new Set(['match', 'problem', 'check', 'solution']);
  const parts = problem.slug.split('-');
  while (parts.length > 1 && generic.has(parts[parts.length - 1])) parts.pop();
  return parts.join('-');
}

function sectionByPrefix(problem: ProblemData, prefixes: string[]): ProblemSection | undefined {
  return (
    problem.sections.find((s) => prefixes.includes(s.id)) ??
    problem.sections.find((s) => prefixes.some((p) => s.id.startsWith(p)))
  );
}

function initials(name: string): string {
  const words = name.replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function clockLabel(date: Date): string {
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Thread timestamps run 3 minutes apart from the real save time. */
function threadTime(savedAt: string | null, index: number): string {
  const base = savedAt ? new Date(savedAt) : null;
  if (base && !Number.isNaN(base.getTime())) {
    return clockLabel(new Date(base.getTime() + index * 3 * 60_000));
  }
  const mins = 9 * 60 + 41 + index * 3;
  return `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function MessageBlock({
  avatar,
  color,
  name,
  time,
  id,
  children,
}: {
  avatar: ReactNode;
  color: string;
  name: string;
  time: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <div className="y1-msg" id={id}>
      <span className="y1-msg-av" style={{ background: color }} aria-hidden="true">
        {avatar}
      </span>
      <div className="y1-msg-main">
        <span className="y1-msg-name">
          {name}
          <span className="y1-msg-time">{time}</span>
        </span>
        {children}
      </div>
    </div>
  );
}

function Inner({
  user,
  walkthroughTotal,
  collections,
  walkthroughs,
  withPillNav = false,
}: {
  user: AuthUser;
  walkthroughTotal: number;
  collections: PilotCollectionRow[];
  walkthroughs: PilotProblemRow[];
  /** Pilot-only: /yours1 shows the shared black pill above the
      workspace; live /yours (same component) keeps the old header. */
  withPillNav?: boolean;
}) {
  const router = useRouter();
  const { dark, ready } = useSharedTheme();
  const [state, setState] = useState<LoadState>('loading');
  const [entries, setEntries] = useState<SavedEntry[]>([]);
  const [removing, setRemoving] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [wsOpen, setWsOpen] = useState(false);
  const [walkOpen, setWalkOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(true);
  const [openCollectionIds, setOpenCollectionIds] = useState<string[]>([]);
  const [openContext, setOpenContext] = useState<string | null>(null);
  const [unread, setUnread] = useState<number | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const threadScrollRef = useRef<HTMLDivElement>(null);
  const [approachDialogForSlug, setApproachDialogForSlug] = useState<string | null>(null);
  const [approachStepTotal, setApproachStepTotal] = useState(0);
  const [approachStepRead, setApproachStepRead] = useState(0);
  const approachCardRef = useRef<HTMLButtonElement>(null);
  const approachCloseRef = useRef<HTMLButtonElement>(null);
  const approachScrollRef = useRef<HTMLDivElement>(null);

  const fetchEntries = useCallback(async (): Promise<SavedEntry[]> => {
    const res = await fetch('/api/saved', { credentials: 'same-origin' });
    if (!res.ok) throw new Error('load failed');
    const data = (await res.json().catch(() => null)) as { saved?: SavedEntry[] } | null;
    return Array.isArray(data?.saved) ? data.saved : [];
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchEntries()
      .then((list) => {
        if (!cancelled) {
          setEntries(list);
          setState('ready');
        }
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [fetchEntries]);

  /* Support unread count for the rail row; silent when it cannot load. */
  useEffect(() => {
    let cancelled = false;
    fetch('/api/support', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { unreadTotal?: number; threads?: { unreadForViewer?: number }[] } | null) => {
        if (cancelled || !data) return;
        if (typeof data.unreadTotal === 'number') setUnread(data.unreadTotal);
        else if (Array.isArray(data.threads)) {
          setUnread(data.threads.reduce((sum, t) => sum + (t.unreadForViewer ?? 0), 0));
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  /* ⌘K / Ctrl+K focuses the rail search, like the mock promises. */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const savedProblems = useMemo(
    () =>
      entries
        .map((entry) => ({ entry, problem: getProblemBySlug(entry.slug) }))
        .filter(
          (item): item is { entry: SavedEntry; problem: ProblemData } => Boolean(item.problem),
        ),
    [entries],
  );

  const previewProblem = useMemo(() => getProblemBySlug(PREVIEW_SLUG), []);
  const openedProblem = useMemo(
    () => (selectedSlug ? getProblemBySlug(selectedSlug) : undefined),
    [selectedSlug],
  );
  const selectedItem = selectedSlug
    ? (savedProblems.find((item) => item.problem.slug === selectedSlug) ?? null)
    : (savedProblems[0] ?? null);
  const fallbackPreview =
    !selectedItem && !openedProblem && state === 'ready' && savedProblems.length === 0
      ? previewProblem
      : undefined;
  const selectedProblem: ProblemData | undefined =
    selectedItem?.problem ?? openedProblem ?? fallbackPreview;
  const isPreview = Boolean(fallbackPreview && selectedProblem);
  const isSavedOpen = Boolean(
    selectedItem && selectedProblem?.slug === selectedItem.problem.slug,
  );
  const selectedSavedAt = isSavedOpen ? (selectedItem?.entry.savedAt ?? null) : null;

  useEffect(() => {
    threadScrollRef.current?.scrollTo({ top: 0 });
  }, [selectedProblem?.slug]);

  async function retry() {
    setState('loading');
    try {
      setEntries(await fetchEntries());
      setState('ready');
    } catch {
      setState('error');
    }
  }

  async function remove(slug: string) {
    if (removing) return;
    const previous = entries;
    const remaining = savedProblems.filter((item) => item.problem.slug !== slug);
    setRemoving(slug);
    setEntries((current) => current.filter((entry) => entry.slug !== slug));
    if (selectedSlug === slug) {
      setSelectedSlug(remaining[0]?.problem.slug ?? null);
      setOpenContext(null);
    }
    try {
      const res = await fetch('/api/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ slug, saved: false }),
      });
      const data = (await res.json().catch(() => null)) as { saved?: unknown } | null;
      if (!res.ok || data?.saved !== false) {
        setEntries(previous);
      }
    } catch {
      setEntries(previous);
    } finally {
      setRemoving(null);
    }
  }

  /* Right-panel save-icon toggle (1 Jan 2027, moved same day from the
     centre title row to the Patterns row at Yash's correction):
     save/unsave the problem open in the centre thread via the same
     POST /api/saved the problem-page
     Save button uses -- problem reference only, no code sync. Unlike
     the rail X (remove() above), this keeps the open problem in the
     centre; only the left Saved list/count and this button sync. */
  async function toggleCentreSave() {
    if (!selectedProblem || saving || removing) return;
    const slug = selectedProblem.slug;
    const next = !isSavedOpen;
    const previous = entries;
    if (!selectedSlug) setSelectedSlug(slug);
    setSaving(slug);
    setEntries((current) =>
      next
        ? current.some((entry) => entry.slug === slug)
          ? current
          : [{ slug, savedAt: new Date().toISOString() }, ...current]
        : current.filter((entry) => entry.slug !== slug),
    );
    try {
      const res = await fetch('/api/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ slug, saved: next }),
      });
      const data = (await res.json().catch(() => null)) as { saved?: unknown } | null;
      if (!res.ok || data?.saved !== next) {
        setEntries(previous);
      }
    } catch {
      setEntries(previous);
    } finally {
      setSaving(null);
    }
  }

  function selectProblem(slug: string) {
    setOpenContext(null);
    setSelectedSlug(slug);
    if (window.innerWidth < 720) {
      document.getElementById('y1-thread-pane')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function openProblem(slug: string, context: string) {
    setOpenContext(context);
    setSelectedSlug(slug);
    if (window.innerWidth < 720) {
      document.getElementById('y1-thread-pane')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function selectFirstSaved() {
    const first = savedProblems[0]?.problem;
    if (first) selectProblem(first.slug);
    else scrollToId('y1-thread-pane');
  }

  const handle = user.displayUsername ?? user.username;
  const profileHref = handle ? `/@${encodeURIComponent(handle)}` : '/profile';

  const filteredSaved = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return savedProblems;
    return savedProblems.filter(({ problem }) =>
      [problem.slug, problem.title, String(problem.number), problem.difficulty, ...problem.tags]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [savedProblems, query]);

  const searching = query.trim().length > 0;

  const filteredWalkthroughs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return walkthroughs;
    return walkthroughs.filter((problem) =>
      [problem.slug, problem.title, String(problem.number), problem.difficulty, ...problem.tags]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [walkthroughs, query]);

  const walkListOpen = walkOpen || searching;

  /* Branched rail menu (31 Dec 2026): Walkthroughs, Saved problems and
     every collection are branched sections in one menu. Clicking a
     problem opens exactly what it opened before (centre thread via
     openProblem/selectProblem, same contexts). Search still forces
     sections open and filters their rows, as the old lists did. */
  const visibleCollections = collections.map((collection) => ({
    ...collection,
    visibleProblems: searching
      ? collection.problems.filter((problem) =>
          [problem.slug, problem.title, String(problem.number), problem.difficulty, ...problem.tags]
            .join(' ')
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        )
      : collection.problems,
  })).filter((collection) => !searching || collection.visibleProblems.length > 0);

  function branchedChild(problem: PilotProblemRow, trailing?: ReactNode) {
    // Clean problem name only (31 Dec): the same title shown in the
    // centre thread. No slug, no leading #, no #number/difficulty meta
    // crowding the row; saved rows keep their X trailing control.
    return {
      value: problem.slug,
      label: problem.title,
      ...(trailing ? { trailing } : {}),
    };
  }

  const branchedItems: BranchedMenuItem[] = [
    {
      label: 'Walkthroughs',
      icon: <MessagesSquare size={16} aria-hidden="true" />,
      count: walkthroughTotal,
      children: filteredWalkthroughs.map((problem) => branchedChild(problem)),
      empty: filteredWalkthroughs.length === 0 ? (
        <p className="y1-rail-empty">No walkthroughs match \u201c{query.trim()}\u201d.</p>
      ) : undefined,
      footer: (
        <Link href="/problems" className="y1-side-all">
          Open all walkthroughs <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      ),
    },
    {
      label: 'Saved problems',
      icon: <Bookmark size={16} aria-hidden="true" />,
      count: savedProblems.length,
      children:
        state === 'ready' && filteredSaved.length > 0
          ? filteredSaved.map(({ problem }) =>
              branchedChild(problem, (
                <button
                  type="button"
                  className="bm__trailing"
                  aria-label={`Remove ${problem.title} from your saved problems`}
                  disabled={removing === problem.slug}
                  onClick={(event) => {
                    event.stopPropagation();
                    void remove(problem.slug);
                  }}
                >
                  {removing === problem.slug ? '\u2026' : <X size={14} aria-hidden="true" />}
                </button>
              )),
            )
          : state === 'ready' && savedProblems.length === 0 && previewProblem
            ? [branchedChild(previewProblem, <span className="y1-chan-chip">Preview</span>)]
            : [],
      empty:
        state === 'loading' ? (
          <p className="y1-rail-empty" role="status">Loading your saved problems\u2026</p>
        ) : state === 'error' ? (
          <p className="y1-rail-empty">Could not load saved problems.</p>
        ) : savedProblems.length === 0 && !previewProblem ? (
          <p className="y1-rail-empty">
            Nothing saved yet \u2014 open any walkthrough and press Save, and it will wait here.
          </p>
        ) : savedProblems.length > 0 ? (
          <p className="y1-rail-empty">No saved problems match \u201c{query.trim()}\u201d.</p>
        ) : undefined,
      footer:
        state === 'ready' && savedProblems.length === 0 && previewProblem ? (
          <p className="y1-rail-empty">
            Nothing saved yet \u2014 open any walkthrough and press Save, and it will wait here.
          </p>
        ) : undefined,
    },
    ...visibleCollections.map((collection) => ({
      label: collection.name,
      icon: <FolderOpen size={16} aria-hidden="true" />,
      count: collection.count,
      children: collection.visibleProblems.map((problem) => branchedChild(problem)),
      footer: (
        <Link href={`/collections#${collection.id}`} className="y1-side-all">
          Open collection page <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      ),
    })),
  ];

  const branchedOpenSections: number[] = [
    ...(walkListOpen ? [0] : []),
    ...(savedOpen ? [1] : []),
    ...visibleCollections.flatMap((collection, i) =>
      searching || openCollectionIds.includes(collection.id) ? [i + 2] : [],
    ),
  ];

  function handleBranchedToggle(index: number, isOpen: boolean) {
    if (index === 0) setWalkOpen(isOpen);
    else if (index === 1) setSavedOpen(isOpen);
    else {
      const collection = visibleCollections[index - 2];
      if (!collection) return;
      setOpenCollectionIds((current) =>
        isOpen
          ? current.includes(collection.id)
            ? current
            : [...current, collection.id]
          : current.filter((id) => id !== collection.id),
      );
    }
  }

  function handleBranchedSelect(value: string, _item: unknown, index: number) {
    if (index === 0) openProblem(value, 'Walkthroughs');
    else if (index === 1) selectProblem(value);
    else {
      const collection = visibleCollections[index - 2];
      if (collection) openProblem(value, collection.name);
    }
  }


  const problemSection = selectedProblem ? sectionByPrefix(selectedProblem, ['problem']) : undefined;
  const intuitionSection = selectedProblem ? sectionByPrefix(selectedProblem, ['intuition']) : undefined;
  const approachSection = selectedProblem ? sectionByPrefix(selectedProblem, ['approach']) : undefined;
  const dryRunSection = selectedProblem
    ? sectionByPrefix(selectedProblem, ['walkthrough', 'dry'])
    : undefined;
  const complexitySection = selectedProblem ? sectionByPrefix(selectedProblem, ['complexity']) : undefined;
  const usedSections = new Set(
    [problemSection, intuitionSection, approachSection, dryRunSection, complexitySection]
      .filter(Boolean)
      .map((s) => (s as ProblemSection).id),
  );
  const extraSections = selectedProblem
    ? selectedProblem.sections.filter((s) => !usedSections.has(s.id))
    : [];
  const manim = selectedProblem ? getManimByProblemSlug(selectedProblem.slug) : undefined;
  const manimDuration = manim ? formatManimDuration(manim.durationSeconds) : null;
  const approachTitle = approachSection?.title ?? 'Approach';
  const isApproachDialoguePilot =
    selectedProblem?.slug === APPROACH_DIALOG_SLUG && Boolean(approachSection);
  const approachDialogOpen =
    approachDialogForSlug !== null && approachDialogForSlug === selectedProblem?.slug;

  const closeApproachDialogue = useCallback(() => {
    setApproachDialogForSlug(null);
  }, []);

  const updateApproachProgress = useCallback(() => {
    const scroller = approachScrollRef.current;
    if (!scroller) return;
    const items = Array.from(scroller.querySelectorAll<HTMLElement>('.y1-approach-dialog-body li'));
    setApproachStepTotal(items.length);
    const scrollerRect = scroller.getBoundingClientRect();
    const threshold = scroller.scrollTop + scroller.clientHeight * 0.65;
    let read = 0;
    for (const item of items) {
      const itemTop = item.getBoundingClientRect().top - scrollerRect.top + scroller.scrollTop;
      if (itemTop <= threshold) read += 1;
      else break;
    }
    if (items.length > 0 && scroller.scrollHeight <= scroller.clientHeight + 1) {
      read = items.length;
    }
    setApproachStepRead(read);
  }, []);

  useEffect(() => {
    if (!approachDialogOpen) return;
    const cardButton = approachCardRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = requestAnimationFrame(() => {
      updateApproachProgress();
      approachCloseRef.current?.focus();
    });
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') closeApproachDialogue();
    }
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      cardButton?.focus();
    };
  }, [approachDialogOpen, closeApproachDialogue, updateApproachProgress]);
  const savedDateLabel = selectedSavedAt
    ? new Date(selectedSavedAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  const playgroundHref = PLAYGROUND_ENTRY_PATH; // entry gate: mints the signed pass, then lands on /playground

  /* Smooth dark <-> white shift on /yours: shared next-themes class sync
     (ready gate avoids a transition on the initial mount sync). */
  useThemeShift(rootRef, ready ? dark : undefined, withPillNav);

  return (
    <div ref={rootRef} className="a1-root" data-theme={dark ? 'dark' : 'light'}>
      {withPillNav ? <PilotPillNav currentHref="/yours" /> : null}
      <div className="y1-backdrop">
        {/* Holo Mosaic over the peach backdrop (pilot alias only; live
            /yours renders this same component without the pill flag and
            gets no canvas). Tiles sit behind the shell and panels. */}
        {withPillNav ? <PilotHoloBackdrop dark={dark} accent="ember" variation={4} soft /> : null}
        <div className="y1-shell">
          {/* ------- left rail ------- */}
          <aside className="y1-rail" aria-label="Yours navigation and saved problems">
            <div className="y1-ws-wrap">
              <button
                type="button"
                className="y1-ws"
                aria-expanded={wsOpen}
                aria-haspopup="menu"
                onClick={() => setWsOpen((v) => !v)}
              >
                <span className="y1-ws-badge" aria-hidden="true">{'{ }'}</span>
                intCP
                <ChevronDown size={16} aria-hidden="true" />
              </button>
              {wsOpen && (
                <div className="y1-menu" role="menu" aria-label="Workspace">
                  <Link href="/" role="menuitem" onClick={() => setWsOpen(false)}>Home <small>intCP</small></Link>
                  <Link href="/problems" role="menuitem" onClick={() => setWsOpen(false)}>Problems <small>{walkthroughTotal} walkthroughs</small></Link>
                  <Link href="/collections" role="menuitem" onClick={() => setWsOpen(false)}>Collections <small>patterns</small></Link>
                  <Link href="/yours" role="menuitem" onClick={() => setWsOpen(false)}>Yours <small>this page</small></Link>
                </div>
              )}
            </div>

            <form
              className="y1-search"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                const q = query.trim();
                router.push(q ? `/problems?q=${encodeURIComponent(q)}` : '/problems#problems-search');
              }}
            >
              <label htmlFor="yours1-search" className="sr-only">Search problems</label>
              <Search size={16} aria-hidden="true" />
              <input
                id="yours1-search"
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search problems"
                autoComplete="off"
              />
              <kbd aria-hidden="true">⌘K</kbd>
            </form>

            <nav className="y1-nav-desktop" aria-label="Yours">
              <button type="button" className="y1-navrow" onClick={selectFirstSaved}>
                <Inbox size={17} aria-hidden="true" /> Revision queue
                <span className="y1-count">{savedProblems.length}</span>
              </button>
              <button
                type="button"
                className="y1-navrow"
                aria-expanded={walkListOpen}
                onClick={() => setWalkOpen((v) => !v)}
              >
                <MessagesSquare size={17} aria-hidden="true" /> Walkthroughs
                <span className="y1-count">{walkthroughTotal}</span>
                <ChevronDown
                  size={15}
                  className={`y1-chev${walkListOpen ? ' y1-chev-open' : ''}`}
                  aria-hidden="true"
                />
              </button>
              <a
                href={playgroundHref}
                className="y1-navrow"
                {...(selectedProblem ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <Terminal size={17} aria-hidden="true" /> Playground
              </a>
              <button type="button" className="y1-navrow" onClick={() => scrollToId('y1-inbox')}>
                <LifeBuoy size={17} aria-hidden="true" /> Support inbox
                {unread !== null && unread > 0 ? (
                  <span className="y1-count-dot" aria-label={`${unread} unread`}>{unread}</span>
                ) : null}
              </button>
            </nav>

            <div className="y1-nav-mobile" aria-label="Yours">
              <button type="button" className="y1-nav-chip" onClick={selectFirstSaved}>
                <Inbox size={15} aria-hidden="true" /> Revision queue <span className="y1-count">{savedProblems.length}</span>
              </button>
              <button
                type="button"
                className="y1-nav-chip"
                aria-expanded={walkListOpen}
                onClick={() => setWalkOpen((v) => !v)}
              >
                <MessagesSquare size={15} aria-hidden="true" /> Walkthroughs <span className="y1-count">{walkthroughTotal}</span>
              </button>
              <a
                href={playgroundHref}
                className="y1-nav-chip"
                {...(selectedProblem ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <Terminal size={15} aria-hidden="true" /> Playground
              </a>
              <button type="button" className="y1-nav-chip" onClick={() => scrollToId('y1-inbox')}>
                <LifeBuoy size={15} aria-hidden="true" /> Support inbox
              </button>
            </div>

            <BranchedMenu
              items={branchedItems}
              openSections={branchedOpenSections}
              activeValue={selectedProblem?.slug ?? ''}
              onToggle={handleBranchedToggle}
              onSelect={handleBranchedSelect}
              width={260}
              rowHeight={44}
              indent={36}
              trunk={14}
              fontSize={14}
              maxVisibleRows={7}
              className="y1-branched"
            />

            <div className="y1-user">
              <span className="y1-user-av" aria-hidden="true">{initials(user.name)}</span>
              <div className="y1-user-meta">
                <div className="y1-user-name">{user.name}</div>
                <div className="y1-user-handle">{handle ? `@${handle}` : 'Your intCP account'}</div>
              </div>
              <Link href={profileHref} className="y1-user-profile">Profile</Link>
            </div>
          </aside>

          {/* ------- centre thread ------- */}
          <section className="y1-thread" id="y1-thread-pane" aria-label={selectedProblem ? `Problem thread: ${selectedProblem.title}` : 'Problem thread'}>
            <header className="y1-thread-head">
              <Hash size={20} aria-hidden="true" />
              <div style={{ minWidth: 0 }}>
                <h1 className="y1-chan-title">
                  {selectedProblem ? channelLabel(selectedProblem) : 'Yours'}
                </h1>
                {selectedProblem && (
                  <div className="y1-chan-sub">
                    #{selectedProblem.number} · {selectedProblem.title} · {selectedProblem.difficulty}
                    {isPreview ? (
                      <span className="y1-chip">Preview — not saved yet</span>
                    ) : isSavedOpen && savedDateLabel ? (
                      <span className="y1-chip">Saved {savedDateLabel}</span>
                    ) : openContext ? (
                      <span className="y1-chip">{openContext}</span>
                    ) : null}
                  </div>
                )}
              </div>
              {selectedProblem && (
                <div className="y1-head-avs" aria-label="Jump to a section">
                  <button type="button" className="y1-head-av" style={{ background: '#65a30d' }} title="Intuition" aria-label="Jump to Intuition" onClick={() => scrollToId('y1-intuition')}>I</button>
                  <button type="button" className="y1-head-av" style={{ background: '#0e7490' }} title="Dry run" aria-label="Jump to Dry run" onClick={() => scrollToId('y1-dryrun')}>DR</button>
                  <button type="button" className="y1-head-av" style={{ background: '#b45309' }} title="Approach" aria-label="Jump to Approach" onClick={() => scrollToId('y1-approach')}>A</button>
                  <button type="button" className="y1-head-av" style={{ background: '#7c3aed' }} title="Solutions" aria-label="Jump to solutions" onClick={() => scrollToId('y1-solutions')}>{'</>'}</button>
                  <button type="button" className="y1-head-av" style={{ background: '#be123c' }} title="Manim scene" aria-label="Jump to Manim scene" onClick={() => scrollToId(manim ? 'y1-manim' : 'y1-solutions')}>M</button>
                </div>
              )}
            </header>

            <div className="y1-thread-scroll" ref={threadScrollRef}>
              <div className="y1-thread-inner">
                {state === 'loading' ? (
                  <div className="y1-state-card" aria-busy="true">
                    <p role="status">Loading your saved problems…</p>
                  </div>
                ) : state === 'error' ? (
                  <div className="y1-state-card">
                    <p>Your saved problems could not be loaded.</p>
                    <button type="button" className="y1-btn" onClick={() => void retry()}>Try again</button>
                  </div>
                ) : !selectedProblem ? (
                  <div className="y1-state-card">
                    <p>No saved problems yet. Open any walkthrough and press Save — it will wait for you here.</p>
                    <Link href="/problems" className="y1-btn y1-btn-primary">Browse problems</Link>
                  </div>
                ) : (
                  <>
                    {isPreview && (
                      <div className="y1-preview-note">
                        <span>
                          <strong>Preview thread.</strong> Nothing is saved to your account yet — this is{' '}
                          #{selectedProblem.number} {selectedProblem.title}, shown so the layout reads like the
                          reference. Saw it on the live page with Save to pin it here.
                        </span>
                        <Link href="/problems">Browse problems</Link>
                      </div>
                    )}

                    <MessageBlock avatar="PS" color="#0f766e" name="Problem statement" time={threadTime(selectedSavedAt, 0)} id="y1-problem">
                      <p className="y1-msg-text">{selectedProblem.description}</p>
                      {isApproachDialoguePilot ? (
                        <button
                          type="button"
                          ref={approachCardRef}
                          className="y1-attach y1-approach-card"
                          aria-haspopup="dialog"
                          aria-expanded={approachDialogOpen}
                          aria-controls="y1-approach-dialog"
                          onClick={() => {
                            setApproachStepTotal(0);
                            setApproachStepRead(0);
                            setApproachDialogForSlug(selectedProblem.slug);
                          }}
                        >
                          <span className="y1-attach-ic"><FileText size={16} aria-hidden="true" /></span>
                          <span>
                            <strong>{approachTitle}</strong>
                            <small>Walkthrough · Java + C++ · {selectedProblem.difficulty}</small>
                          </span>
                        </button>
                      ) : (
                        <Link href={`/problems/${selectedProblem.slug}`} className="y1-attach">
                          <span className="y1-attach-ic"><FileText size={16} aria-hidden="true" /></span>
                          <span>
                            <strong>{approachTitle}</strong>
                            <small>Walkthrough · Java + C++ · {selectedProblem.difficulty}</small>
                          </span>
                        </Link>
                      )}
                      {problemSection && (
                        <details className="y1-details-more">
                          <summary>Examples &amp; constraints</summary>
                          <div className="y1-prose" dangerouslySetInnerHTML={{ __html: problemSection.content }} />
                        </details>
                      )}
                    </MessageBlock>

                    {intuitionSection && (
                      <MessageBlock avatar="I" color="#65a30d" name="Intuition" time={threadTime(selectedSavedAt, 1)} id="y1-intuition">
                        <div className="y1-prose" dangerouslySetInnerHTML={{ __html: intuitionSection.content }} />
                      </MessageBlock>
                    )}

                    {approachSection && (
                      <MessageBlock avatar="A" color="#b45309" name="Approach" time={threadTime(selectedSavedAt, 2)} id="y1-approach">
                        <div className="y1-prose" dangerouslySetInnerHTML={{ __html: approachSection.content }} />
                      </MessageBlock>
                    )}

                    {dryRunSection && (
                      <MessageBlock avatar="DR" color="#0e7490" name="Dry run" time={threadTime(selectedSavedAt, 3)} id="y1-dryrun">
                        <div className="y1-prose" dangerouslySetInnerHTML={{ __html: dryRunSection.content }} />
                      </MessageBlock>
                    )}

                    {complexitySection && (
                      <MessageBlock avatar="C" color="#7c3aed" name="Complexity" time={threadTime(selectedSavedAt, 4)} id="y1-complexity">
                        <div className="y1-prose" dangerouslySetInnerHTML={{ __html: complexitySection.content }} />
                      </MessageBlock>
                    )}

                    {extraSections.map((section, i) => (
                      <MessageBlock
                        key={section.id}
                        avatar={initials(section.title)}
                        color={AVATAR_COLORS[(i + 3) % AVATAR_COLORS.length]}
                        name={section.title}
                        time={threadTime(selectedSavedAt, 5 + i)}
                        id={`y1-section-${section.id}`}
                      >
                        <div className="y1-prose" dangerouslySetInnerHTML={{ __html: section.content }} />
                      </MessageBlock>
                    ))}

                    <MessageBlock avatar={<Code2 size={16} aria-hidden="true" />} color="#0369a1" name="Java + C++ solutions" time={threadTime(selectedSavedAt, 5 + extraSections.length)} id="y1-solutions">
                      <div style={{ marginTop: 10, maxWidth: 700 }}>
                        <CodeTabs solutions={selectedProblem.solutions} />
                      </div>
                      <Link href={`/problems/${selectedProblem.slug}#code`} className="y1-msg-link">
                        Open in the full walkthrough <ArrowUpRight size={15} aria-hidden="true" />
                      </Link>
                    </MessageBlock>

                    {manim ? (
                      <MessageBlock avatar={<Clapperboard size={16} aria-hidden="true" />} color="#be123c" name="Manim scene" time={threadTime(selectedSavedAt, 6 + extraSections.length)} id="y1-manim">
                        <div className="y1-manim-box">
                          {selectedProblem.slug === 'cyclic-shift-cipher' ? (
                            <ManimPlayer slug="cyclic-shift-cipher-blend" title="Cyclic Shift Cipher — blended cut" durationSeconds={18} />
                          ) : (
                            <ManimPlayer slug={manim.problemSlug} title={manim.title} durationSeconds={manim.durationSeconds} />
                          )}
                        </div>
                        <p className="y1-msg-text">{manim.description}</p>
                        <Link href="/manim" className="y1-msg-link">
                          <Play size={14} aria-hidden="true" /> See all Manim animations
                        </Link>
                      </MessageBlock>
                    ) : (
                      <MessageBlock avatar={<Clapperboard size={16} aria-hidden="true" />} color="#be123c" name="Manim scene" time={threadTime(selectedSavedAt, 6 + extraSections.length)} id="y1-manim">
                        <p className="y1-msg-text">No Manim scene for this one yet — it is still drawn live in the browser when it lands.</p>
                        <Link href="/manim" className="y1-msg-link">
                          Browse Manim scenes <ArrowUpRight size={15} aria-hidden="true" />
                        </Link>
                      </MessageBlock>
                    )}

                    <div className="y1-thread-end">
                      <Link href={`/problems/${selectedProblem.slug}`} className="y1-btn y1-btn-primary" target="_blank" rel="noopener noreferrer">
                        Open full walkthrough
                      </Link>
                      <a href={selectedProblem.leetcodeUrl} target="_blank" rel="noopener noreferrer" className="y1-btn">
                        View on LeetCode <ExternalLink size={14} aria-hidden="true" />
                      </a>
                      {isSavedOpen && (
                        <button
                          type="button"
                          className="y1-btn y1-btn-danger"
                          disabled={removing === selectedProblem.slug}
                          onClick={() => void remove(selectedProblem.slug)}
                        >
                          {removing === selectedProblem.slug ? 'Removing…' : 'Remove from saved'}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* ------- right pane: Patterns, Pinned, Account ------- */}
          <aside className="y1-details" aria-label="Problem patterns and pinned links">
            <div>
              {selectedProblem && (
                <>
                  <p className="y1-d-label">Patterns</p>
                  <div className="y1-tags-row">
                    <div className="y1-tags">
                      {selectedProblem.tags.map((tag) => (
                        <Link key={tag} href={`/problems?pattern=${encodeURIComponent(tag)}`} className="y1-tag">
                          {tag}
                        </Link>
                      ))}
                    </div>
                    <button
                      type="button"
                      className={`y1-save-icon${isSavedOpen ? ' is-saved' : ''}`}
                      aria-pressed={isSavedOpen}
                      aria-label={isSavedOpen ? `Remove ${selectedProblem.title} from your saved problems` : `Save ${selectedProblem.title}`}
                      title={isSavedOpen ? 'Saved \u2014 press to remove' : 'Save this walkthrough to Saved problems'}
                      disabled={state !== 'ready' || saving !== null || removing !== null}
                      onClick={() => void toggleCentreSave()}
                    >
                      {isSavedOpen ? (
                        <Bookmark size={18} fill="currentColor" aria-hidden="true" />
                      ) : (
                        <Bookmark size={18} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="y1-d-pinned-wrap">
              <p className="y1-d-label">Pinned</p>
              {selectedProblem ? (
                <>
                  <button type="button" className="y1-pin" onClick={() => scrollToId('y1-solutions')}>
                    <span className="y1-pin-ic"><Code2 size={18} aria-hidden="true" /></span>
                    <span>
                      <strong>Java + C++ solutions</strong>
                      <small>#{selectedProblem.number} · {selectedProblem.difficulty}</small>
                    </span>
                  </button>
                  <Link href="/manim" className="y1-pin" target="_blank" rel="noopener noreferrer">
                    <span className="y1-pin-ic"><Clapperboard size={18} aria-hidden="true" /></span>
                    <span>
                      <strong>Manim scene</strong>
                      <small>{manim ? <>Drawn live{manimDuration ? ` \u00b7 ${manimDuration}` : ''}</> : 'No scene yet \u2014 browse all'}</small>
                    </span>
                    <ArrowUpRight size={15} className="y1-pin-arrow" aria-hidden="true" />
                  </Link>
                  <Link href={`/problems/${selectedProblem.slug}`} className="y1-pin" target="_blank" rel="noopener noreferrer">
                    <span className="y1-pin-ic"><FileText size={18} aria-hidden="true" /></span>
                    <span>
                      <strong>Full walkthrough</strong>
                      <small>Steps, visualization &amp; Further Reading</small>
                    </span>
                    <ArrowUpRight size={15} className="y1-pin-arrow" aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <p className="y1-d-about">Saved solutions and scenes pin here once a problem is selected.</p>
              )}

              <a
                href={playgroundHref}
                className="y1-pin"
                {...(selectedProblem ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <span className="y1-pin-ic"><Terminal size={18} aria-hidden="true" /></span>
                <span>
                  <strong>Playground</strong>
                  <small>Run Java with Scanner input, in your browser</small>
                </span>
                <ArrowUpRight size={15} className="y1-pin-arrow" aria-hidden="true" />
              </a>
              <Link href="/studio" className="y1-pin" target="_blank" rel="noopener noreferrer">
                <span className="y1-pin-ic"><Clapperboard size={18} aria-hidden="true" /></span>
                <span>
                  <strong>Studio</strong>
                  <small>Animate your own scenes, in your browser</small>
                </span>
                <ArrowUpRight size={15} className="y1-pin-arrow" aria-hidden="true" />
              </Link>
              {selectedProblem && (
                <a href={selectedProblem.leetcodeUrl} target="_blank" rel="noopener noreferrer" className="y1-pin">
                  <span className="y1-pin-ic"><ExternalLink size={18} aria-hidden="true" /></span>
                  <span>
                    <strong>LeetCode</strong>
                    <small>View the original problem</small>
                  </span>
                  <ArrowUpRight size={15} className="y1-pin-arrow" aria-hidden="true" />
                </a>
              )}

              <p className="y1-d-label">Account</p>
              <div className="y1-account-mini">
                <div style={{ fontWeight: 650 }}>{user.name}</div>
                <div className="y1-handle">{handle ? `@${handle}` : user.email}</div>
                <div className="y1-account-links">
                  <Link href={profileHref}>Profile</Link>
                  <Link href="/yours">Open Yours</Link>
                </div>
              </div>
              <p className="y1-d-label" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <Bookmark size={13} aria-hidden="true" /> {savedProblems.length} saved · {walkthroughTotal} walkthroughs
              </p>
            </div>
          </aside>
        </div>

        {/* ------- below the shell: live Yours member card + inbox ------- */}
        <div className="y1-below">
          <section className="y1-member-panel" aria-label="Your member card">
            <h2>Yours</h2>
            <p>
              Your corner of intCP: the playground and every walkthrough you save. Saved problems stay
              with your account, so they are here whenever you sign in.
            </p>
            <MemberCard name={user.name} handle={handle} />
            <Link href={profileHref} className="y1-msg-link" style={{ marginTop: 0 }}>
              View profile <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </section>
          <div className="y1-inbox-panel" id="y1-inbox">
            <SupportInbox mode="user" />
          </div>
        </div>

        {isApproachDialoguePilot && approachDialogOpen && approachSection ? (
          <div
            className="y1-approach-dialog-backdrop"
            onClick={(event) => {
              if (event.target === event.currentTarget) closeApproachDialogue();
            }}
          >
            <div
              id="y1-approach-dialog"
              className="y1-approach-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="y1-approach-dialog-title"
            >
              <div className="y1-approach-dialog-head">
                <div className="y1-approach-dialog-headtext">
                  <h2 id="y1-approach-dialog-title">{approachSection.title}</h2>
                  <p>{selectedProblem.title} · Approach</p>
                </div>
                <button
                  type="button"
                  ref={approachCloseRef}
                  className="y1-approach-close"
                  aria-label="Close approach"
                  onClick={closeApproachDialogue}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              {approachStepTotal > 0 ? (
                <div
                  className="y1-approach-marks"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={approachStepTotal}
                  aria-valuenow={approachStepRead}
                  aria-label="Approach steps read"
                >
                  {Array.from({ length: approachStepTotal }, (_, index) => (
                    <span
                      key={index}
                      className={`y1-approach-mark${index < approachStepRead ? ' is-read' : ''}`}
                    />
                  ))}
                </div>
              ) : null}
              <div
                ref={approachScrollRef}
                className="y1-approach-dialog-scroll"
                tabIndex={0}
                onScroll={updateApproachProgress}
              >
                <div
                  className="y1-prose y1-approach-dialog-body"
                  dangerouslySetInnerHTML={{ __html: approachSection.content }}
                />
              </div>
            </div>
          </div>
        ) : null}

        <PilotFooter />
      </div>
    </div>
  );
}

export default function YoursPilot({
  walkthroughTotal,
  collections,
  walkthroughs,
  withPillNav = false,
}: {
  walkthroughTotal: number;
  collections: PilotCollectionRow[];
  walkthroughs: PilotProblemRow[];
  withPillNav?: boolean;
}) {
  return (
    <AuthGuard>
      {(user) => (
        <Inner
          user={user}
          walkthroughTotal={walkthroughTotal}
          collections={collections}
          walkthroughs={walkthroughs}
          withPillNav={withPillNav}
        />
      )}
    </AuthGuard>
  );
}
