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
   Playground pin opens the open problem in a new playground tab,
   synced both ways in this browser; successful runs save back here.
   Below the shell: the live member card and the support inbox, so
   nothing live /yours does is dropped. Signed-out visitors never
   reach this component (server gate in app/yours/page.tsx, plus the
   AuthGuard pair below). */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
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
  Plus,
  Search,
  Terminal,
  X,
} from 'lucide-react';
import { getManimByProblemSlug, formatManimDuration } from '@/lib/manim';
import { getProblemBySlug, type ProblemData, type ProblemSection } from '@/lib/problems';
import AuthGuard from '@/components/auth/AuthGuard';
import type { AuthUser } from '@/components/auth/useSession';
import CodeTabs from '@/components/CodeTabs';
import ManimPlayer from '@/components/manim/ManimPlayer';
import MemberCard from '@/components/reactbits/MemberCard';
import SupportInbox from '@/components/support/SupportInbox';
import PilotFooter from '@/components/pilots/PilotFooter';
import {
  parsePlaygroundResult,
  playgroundResultPrefix,
  publishYoursOpen,
  readPlaygroundResult,
  yoursSyncChannel,
  type PlaygroundSyncResult,
  type YoursSyncMessage,
} from '@/lib/yoursPlaygroundSync';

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
  syncScope,
}: {
  user: AuthUser;
  walkthroughTotal: number;
  collections: PilotCollectionRow[];
  walkthroughs: PilotProblemRow[];
  /** Server-session user id; sync only runs when it matches the client session user. */
  syncScope?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isPilotRoute = pathname?.startsWith('/yours1') ?? false;
  const effectiveSyncScope =
    syncScope && syncScope === user.id ? syncScope : null;
  const { resolvedTheme } = useTheme();
  const [state, setState] = useState<LoadState>('loading');
  const [entries, setEntries] = useState<SavedEntry[]>([]);
  const [removing, setRemoving] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [wsOpen, setWsOpen] = useState(false);
  const [walkOpen, setWalkOpen] = useState(false);
  const [openCollectionIds, setOpenCollectionIds] = useState<string[]>([]);
  const [openContext, setOpenContext] = useState<string | null>(null);
  const [unread, setUnread] = useState<number | null>(null);
  const [savedRun, setSavedRun] = useState<PlaygroundSyncResult | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const threadScrollRef = useRef<HTMLDivElement>(null);
  const selectedSlugRef = useRef<string | null>(null);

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

  /* Playground sync: publish whichever problem is open here, load that
     problem's last saved playground result, and update live when a
     playground tab in this browser saves a successful run for it. */
  useEffect(() => {
    selectedSlugRef.current = selectedProblem?.slug ?? null;
    if (!selectedProblem || !effectiveSyncScope) return;
    publishYoursOpen(effectiveSyncScope, selectedProblem.slug);
    const slug = selectedProblem.slug;
    const scope = effectiveSyncScope;
    const raf = window.requestAnimationFrame(() => {
      setSavedRun(readPlaygroundResult(scope, slug));
    });
    return () => window.cancelAnimationFrame(raf);
  }, [selectedProblem, effectiveSyncScope]);

  useEffect(() => {
    if (!effectiveSyncScope) return;
    const scope = effectiveSyncScope;
    const resultPrefix = playgroundResultPrefix(scope);
    const channelName = yoursSyncChannel(scope);
    function applyResult(result: PlaygroundSyncResult | null) {
      if (result && result.scope === scope && result.slug === selectedSlugRef.current && result.mode === 'logic' && result.passed === true && result.passedTests === result.totalTests) {
        setSavedRun(result);
      }
    }
    function onStorage(event: StorageEvent) {
      if (!resultPrefix || !event.key?.startsWith(resultPrefix)) return;
      applyResult(parsePlaygroundResult(event.newValue, scope));
    }
    function onChannel(event: MessageEvent<YoursSyncMessage>) {
      if (event.data?.type === 'result') applyResult(event.data.result);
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

  function toggleCollection(id: string) {
    setOpenCollectionIds((current) =>
      current.includes(id) ? current.filter((c) => c !== id) : [...current, id],
    );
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

  function problemRow(problem: PilotProblemRow, context: string) {
    const active = selectedProblem?.slug === problem.slug;
    const saved = savedProblems.some((item) => item.problem.slug === problem.slug);
    return (
      <button
        key={problem.slug}
        type="button"
        className={`y1-side-row${active ? ' y1-on' : ''}`}
        aria-pressed={active}
        aria-label={`Open ${problem.title} in the thread`}
        onClick={() => openProblem(problem.slug, context)}
      >
        <Hash size={14} aria-hidden="true" />
        <span className="y1-side-row-main">
          <span className="y1-side-row-title">{channelLabel(problem)}</span>
          <small>
            #{problem.number} · {problem.difficulty}
            {saved ? ' · Saved' : ''}
          </small>
        </span>
      </button>
    );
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
  const savedDateLabel = selectedSavedAt
    ? new Date(selectedSavedAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  const playgroundHref = selectedProblem
    ? `/playground?problem=${encodeURIComponent(selectedProblem.slug)}&from=yours`
    : '/playground';
  const savedRunLabel = savedRun && savedRun.slug === selectedProblem?.slug
    ? `Saved ${new Date(savedRun.runAt).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}${savedRun.elapsedMs ? ` · ${Math.round(savedRun.elapsedMs)} ms` : ''}`
    : null;

  const dark = resolvedTheme === 'dark';

  return (
    <div className="a1-root" data-theme={dark ? 'dark' : 'light'}>
      <div className="y1-backdrop">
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
                  <Link href="/yours" role="menuitem" onClick={() => setWsOpen(false)}>Yours <small>{isPilotRoute ? 'live page' : 'this page'}</small></Link>
                  <Link href="/yours1" role="menuitem" onClick={() => setWsOpen(false)}>Yours pilot <small>{isPilotRoute ? 'this page' : 'pilot twin'}</small></Link>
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
              <Link
                href={playgroundHref}
                className="y1-navrow"
                {...(selectedProblem ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <Terminal size={17} aria-hidden="true" /> Playground
              </Link>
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
              <Link
                href={playgroundHref}
                className="y1-nav-chip"
                {...(selectedProblem ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <Terminal size={15} aria-hidden="true" /> Playground
              </Link>
              <button type="button" className="y1-nav-chip" onClick={() => scrollToId('y1-inbox')}>
                <LifeBuoy size={15} aria-hidden="true" /> Support inbox
              </button>
            </div>

            {walkListOpen && (
              <div className="y1-side-list" role="list" aria-label="All walkthroughs">
                {filteredWalkthroughs.length === 0 ? (
                  <p className="y1-rail-empty">No walkthroughs match “{query.trim()}”.</p>
                ) : (
                  filteredWalkthroughs.map((problem) => problemRow(problem, 'Walkthroughs'))
                )}
                <Link href="/problems" className="y1-side-all">
                  Open all walkthroughs <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </div>
            )}

            <div className="y1-label" style={{ paddingTop: 16 }}>
              <span>Saved problems</span>
              <span>{savedProblems.length}</span>
            </div>
            <div className="y1-chan-list" role="list">
              {state === 'loading' ? (
                <p className="y1-rail-empty" role="status">Loading your saved problems…</p>
              ) : state === 'error' ? (
                <p className="y1-rail-empty">Could not load saved problems.</p>
              ) : filteredSaved.length === 0 ? (
                savedProblems.length === 0 ? (
                  <>
                    {previewProblem && (
                      <div className={`y1-chan-row${isPreview ? ' y1-on' : ''}`}>
                        <button
                          type="button"
                          className="y1-chan"
                          aria-pressed={isPreview}
                          onClick={() => selectProblem(previewProblem.slug)}
                        >
                          <Hash size={15} aria-hidden="true" />
                          <span>{channelLabel(previewProblem)}</span>
                          <span className="y1-chan-chip">Preview</span>
                        </button>
                      </div>
                    )}
                    <p className="y1-rail-empty">
                      Nothing saved yet — open any walkthrough and press Save, and it will wait here.
                    </p>
                  </>
                ) : (
                  <p className="y1-rail-empty">No saved problems match “{query.trim()}”.</p>
                )
              ) : (
                filteredSaved.map(({ problem }) => (
                  <div
                    key={problem.slug}
                    className={`y1-chan-row${selectedProblem?.slug === problem.slug ? ' y1-on' : ''}`}
                    role="listitem"
                  >
                    <button
                      type="button"
                      className="y1-chan"
                      aria-pressed={selectedProblem?.slug === problem.slug}
                      aria-label={`Open ${problem.title} in the thread`}
                      onClick={() => selectProblem(problem.slug)}
                    >
                      <Hash size={15} aria-hidden="true" />
                      <span>{channelLabel(problem)}</span>
                    </button>
                    <button
                      type="button"
                      className="y1-chan-remove"
                      aria-label={`Remove ${problem.title} from your saved problems`}
                      disabled={removing === problem.slug}
                      onClick={() => void remove(problem.slug)}
                    >
                      {removing === problem.slug ? '…' : <X size={14} aria-hidden="true" />}
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="y1-label">
              <span>Collections</span>
              <Link href="/collections" aria-label="Add from all collections">
                <Plus size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="y1-coll-list">
              {collections.map((collection) => {
                const q = query.trim().toLowerCase();
                const visibleProblems = searching
                  ? collection.problems.filter((problem) =>
                      [problem.slug, problem.title, String(problem.number), problem.difficulty, ...problem.tags]
                        .join(' ')
                        .toLowerCase()
                        .includes(q),
                    )
                  : collection.problems;
                if (searching && visibleProblems.length === 0) return null;
                const expanded = searching || openCollectionIds.includes(collection.id);
                const active = Boolean(
                  selectedProblem && collection.tags.some((t) => selectedProblem.tags.includes(t)),
                );
                const containsOpen = Boolean(
                  selectedProblem &&
                    visibleProblems.some((problem) => problem.slug === selectedProblem.slug),
                );
                return (
                  <div key={collection.id} className="y1-coll-group">
                    <button
                      type="button"
                      className={`y1-coll y1-coll-btn${active || containsOpen ? ' y1-on' : ''}`}
                      aria-expanded={expanded}
                      aria-label={`${expanded ? 'Close' : 'Open'} ${collection.name} questions`}
                      onClick={() => toggleCollection(collection.id)}
                    >
                      <FolderOpen size={16} aria-hidden="true" />
                      <span>{collection.name}</span>
                      <span className="y1-count">{collection.count}</span>
                      <ChevronDown
                        size={15}
                        className={`y1-chev${expanded ? ' y1-chev-open' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {expanded && (
                      <div
                        className="y1-side-list y1-side-list-nested"
                        role="list"
                        aria-label={`${collection.name} questions`}
                      >
                        {visibleProblems.map((problem) => problemRow(problem, collection.name))}
                        <Link href={`/collections#${collection.id}`} className="y1-side-all">
                          Open collection page <ArrowUpRight size={13} aria-hidden="true" />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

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
                      <Link href={`/problems/${selectedProblem.slug}`} className="y1-attach">
                        <span className="y1-attach-ic"><FileText size={16} aria-hidden="true" /></span>
                        <span>
                          <strong>{approachTitle}</strong>
                          <small>Walkthrough · Java + C++ · {selectedProblem.difficulty}</small>
                        </span>
                      </Link>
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
                      <Link href={`/problems/${selectedProblem.slug}`} className="y1-btn y1-btn-primary">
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
              {selectedProblem && selectedProblem.tags.length > 0 && (
                <>
                  <p className="y1-d-label">Patterns</p>
                  <div className="y1-tags">
                    {selectedProblem.tags.map((tag) => (
                      <Link key={tag} href={`/problems?pattern=${encodeURIComponent(tag)}`} className="y1-tag">
                        {tag}
                      </Link>
                    ))}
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
                  {manim ? (
                    <button type="button" className="y1-pin" onClick={() => scrollToId('y1-manim')}>
                      <span className="y1-pin-ic"><Clapperboard size={18} aria-hidden="true" /></span>
                      <span>
                        <strong>Manim scene</strong>
                        <small>Drawn live{manimDuration ? ` · ${manimDuration}` : ''}</small>
                      </span>
                    </button>
                  ) : (
                    <Link href="/manim" className="y1-pin">
                      <span className="y1-pin-ic"><Clapperboard size={18} aria-hidden="true" /></span>
                      <span>
                        <strong>Manim scene</strong>
                        <small>No scene yet — browse all</small>
                      </span>
                      <ArrowUpRight size={15} className="y1-pin-arrow" aria-hidden="true" />
                    </Link>
                  )}
                  <Link href={`/problems/${selectedProblem.slug}`} className="y1-pin">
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

              <Link
                href={playgroundHref}
                className="y1-pin"
                {...(selectedProblem ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <span className="y1-pin-ic"><Terminal size={18} aria-hidden="true" /></span>
                <span>
                  <strong>Playground</strong>
                  <small>
                    {selectedProblem
                      ? `Opens ${channelLabel(selectedProblem)} in a new tab · synced with Yours`
                      : 'Run Java with Scanner input, in your browser'}
                  </small>
                </span>
                <ArrowUpRight size={15} className="y1-pin-arrow" aria-hidden="true" />
              </Link>
              {savedRunLabel && savedRun && (
                <div className="y1-pin y1-saved-run" role="status">
                  <span className="y1-pin-ic"><Play size={18} aria-hidden="true" /></span>
                  <span className="y1-saved-run-main">
                    <strong>Saved from Playground</strong>
                    <small>{savedRunLabel}</small>
                    <span className="y1-saved-output">{savedRun.output || '(blank output)'}</span>
                  </span>
                </div>
              )}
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
                  {isPilotRoute ? <Link href="/yours">Open live Yours</Link> : <Link href="/yours1">Open /yours1 pilot</Link>}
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

        <PilotFooter />
      </div>
    </div>
  );
}

export default function YoursPilot({
  walkthroughTotal,
  collections,
  walkthroughs,
  syncScope,
}: {
  walkthroughTotal: number;
  collections: PilotCollectionRow[];
  walkthroughs: PilotProblemRow[];
  /** Server-session user id scoping the playground sync to this account's session. */
  syncScope?: string;
}) {
  return (
    <AuthGuard>
      {(user) => (
        <Inner
          user={user}
          walkthroughTotal={walkthroughTotal}
          collections={collections}
          walkthroughs={walkthroughs}
          syncScope={syncScope}
        />
      )}
    </AuthGuard>
  );
}
