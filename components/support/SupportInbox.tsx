'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bell, CheckCircle2, Eraser, LifeBuoy, MailPlus, RotateCcw, Search, Star, Trash2 } from 'lucide-react';
import GhostComposer from './GhostComposer';
import BellNotifyToggle from './BellNotifyToggle';

/**
 * SupportInbox — the two-way support conversation panel, shared by the
 * Yours page (mode="user") and /admin (mode="admin"). Structure follows
 * Yash's chat-panel reference (header, a context strip, avatar-initial
 * rows with name + time and message body, and a composer fixed at the
 * bottom of the thread view) in intCP's own theme: no poll card, no
 * member counts, no reactions. Message bodies always render as React
 * text children, never HTML.
 *
 * Data comes from /api/support (user) and /api/admin/inbox (admin);
 * both return the same normalized thread shapes. Opening a thread
 * marks it read on the viewer's side server-side.
 *
 * Live updates: while the tab is open the panel quietly re-checks the
 * list every 10 seconds (and at once on regaining focus), fetching
 * the open thread only when it changed on the server. A new reply
 * from the other side therefore appears on its own in both the user
 * inbox and the admin panel - no manual page refresh. Background
 * polls never touch composer drafts, never yank the scroll position
 * of someone reading higher up, and stand down while a send or a
 * status action is in flight.
 */

interface MessageView {
  id: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  body: string;
  createdAt: string;
}

interface ThreadSummary {
  id: string;
  subject: string;
  source: string | null;
  failureContext: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  lastSenderRole: string | null;
  unreadForViewer: number;
  rating: number | null;
  // Owner bell opt-in for this thread (default off, server-persisted):
  // on = reply/resolution copy emails with the reply text go to the
  // owner; off = no such copy (generic resolved mail still always
  // goes out). Replies stay visible in this inbox either way.
  notifyOnReply: boolean;
  userMessagesSinceAdminReply: number;
  userName: string | null;
  userUsername: string | null;
  userDisplayUsername: string | null;
  userEmail: string | null;
}

interface ThreadDetail extends ThreadSummary {
  messages: MessageView[];
}

const USER_SUGGESTIONS = [
  'Hi, I need help with the playground.',
  'The Java engine is not loading for me.',
  'My code runs but the output is blank.',
  'I get an error I do not understand. It says:',
  'Something on the site is not working. It happens when:',
];

const ADMIN_SUGGESTIONS = [
  'Thanks for writing in - looking into this now.',
  'Could you share what you clicked or typed before it failed?',
  'I have reproduced this and am working on a fix.',
  'This should be fixed now - please try again and tell me if it still happens.',
];

function fmtTime(value: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
}

function fmtShort(value: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString([], { month: 'numeric', day: 'numeric', year: 'numeric' });
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const USER_MESSAGE_LIMIT = 2;

const POLL_INTERVAL_MS = 10_000;

function threadSignature(thread: ThreadSummary): string {
  return [
    thread.updatedAt,
    thread.lastMessageAt ?? '',
    thread.status,
    thread.rating ?? '',
    thread.notifyOnReply ? 'bell-on' : 'bell-off',
    thread.lastMessagePreview ?? '',
  ].join('|');
}

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={n <= value ? 'text-amber-500' : 'text-ink-muted-48'}
          fill={n <= value ? 'currentColor' : 'none'}
        />
      ))}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'resolved') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 size={11} aria-hidden="true" /> Resolved
      </span>
    );
  }
  if (status === 'investigating') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
        <Search size={11} aria-hidden="true" /> Investigating
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      Open
    </span>
  );
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) {
    const message =
      (typeof data?.error === 'string' ? data.error : null) ??
      (res.status === 401
        ? 'Please sign in to continue.'
        : 'Something went wrong. Please try again.');
    throw new Error(message);
  }
  return data ?? {};
}

export default function SupportInbox({ mode }: { mode: 'user' | 'admin' }) {
  const isAdmin = mode === 'admin';
  const base = isAdmin ? '/api/admin/inbox' : '/api/support';
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ThreadDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [composingNew, setComposingNew] = useState(false);
  const [newDraft, setNewDraft] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [notifyBusy, setNotifyBusy] = useState(false);
  const [notifyError, setNotifyError] = useState<string | null>(null);
  const [confirmCleanup, setConfirmCleanup] = useState<'clear' | 'delete' | null>(null);
  const [cleanupBusy, setCleanupBusy] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);
  // Live-polling guards: the latest selection (to notice a mid-poll
  // thread switch), sends/actions currently in flight (polls stand
  // down instead of overwriting their fresh results), whether a poll
  // is already running, whether the reader sits near the bottom of
  // the open thread (only then does a new message auto-scroll), and
  // the list signature last applied (unchanged polls skip re-render).
  const selectedIdRef = useRef<string | null>(null);
  const mutationsInFlightRef = useRef(0);
  const pollingRef = useRef(false);
  const nearBottomRef = useRef(true);
  const prevThreadRef = useRef<{ id: string | null; count: number }>({ id: null, count: 0 });
  const listSignatureRef = useRef('');

  const unreadTotal = threads.reduce((sum, t) => sum + t.unreadForViewer, 0);

  const fetchList = useCallback(async (): Promise<ThreadSummary[]> => {
    const res = await fetch(base, { credentials: 'same-origin' });
    const data = await readJson(res);
    return Array.isArray(data.threads) ? (data.threads as ThreadSummary[]) : [];
  }, [base]);

  const loadList = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setThreads(await fetchList());
    } catch {
      setLoadError('Your messages could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [fetchList]);

  useEffect(() => {
    let cancelled = false;
    fetchList()
      .then((list) => {
        if (!cancelled) setThreads(list);
      })
      .catch(() => {
        if (!cancelled) setLoadError('Your messages could not be loaded.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchList]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    listSignatureRef.current =
      threads.map((t) => `${threadSignature(t)}#${t.unreadForViewer}`).join(';');
  }, [threads]);

  const detailSignature = detail ? threadSignature(detail) : '';

  // One quiet background check: refresh the list, and pull the open
  // thread only when its server signature actually changed. Drafts
  // live in separate state and the reply composer keeps its key, so
  // a half-typed reply survives; failures keep the last good data.
  const pollOnce = useCallback(async () => {
    if (pollingRef.current || mutationsInFlightRef.current > 0) return;
    if (document.visibilityState !== 'visible') return;
    pollingRef.current = true;
    try {
      const list = await fetchList();
      // A send or action started while this poll was in flight: its
      // own fresh result wins, so drop this older snapshot.
      if (mutationsInFlightRef.current > 0) return;
      const listSig = list
        .map((t) => `${threadSignature(t)}#${t.unreadForViewer}`)
        .join(';');
      if (listSig !== listSignatureRef.current) {
        listSignatureRef.current = listSig;
        setThreads(list);
        setLoadError(null);
      }
      const selId = selectedIdRef.current;
      if (!selId) return;
      const summary = list.find((t) => t.id === selId);
      if (!summary) {
        // Deleted on the other side while open here.
        setDetail(null);
        setSelectedId(null);
        return;
      }
      if (threadSignature(summary) === detailSignature) return;
      const res = await fetch(`${base}/${selId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'mark_read' }),
      });
      if (!res.ok) return;
      const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      const thread = data?.thread as ThreadDetail | undefined;
      if (!thread) return;
      if (mutationsInFlightRef.current > 0 || selectedIdRef.current !== selId) return;
      setDetail(thread);
      setThreads((current) =>
        current.map((t) => (t.id === selId ? { ...t, unreadForViewer: 0 } : t)),
      );
    } catch {
      // Silent background failure: keep what is on screen and let
      // the next tick retry.
    } finally {
      pollingRef.current = false;
    }
  }, [base, detailSignature, fetchList]);

  useEffect(() => {
    const tick = () => void pollOnce();
    const interval = window.setInterval(tick, POLL_INTERVAL_MS);
    const onWake = () => {
      if (document.visibilityState === 'visible') void pollOnce();
    };
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', onWake);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', onWake);
    };
  }, [pollOnce]);

  // Scroll to the newest message when a thread opens, and when a new
  // message lands while the reader is already near the bottom. A
  // reader scrolled up into history is left exactly where they are.
  useEffect(() => {
    const el = messagesRef.current;
    if (!el) return;
    const count = detail?.messages.length ?? 0;
    const currentId = detail?.id ?? selectedId;
    if (prevThreadRef.current.id !== currentId) {
      el.scrollTop = el.scrollHeight;
      nearBottomRef.current = true;
    } else if (count > prevThreadRef.current.count && nearBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
    prevThreadRef.current = { id: currentId, count };
  }, [detail?.messages.length, detail?.id, selectedId]);

  async function openThread(id: string) {
    selectedIdRef.current = id;
    mutationsInFlightRef.current += 1;
    setSelectedId(id);
    setDetail(null);
    setDetailLoading(true);
    setReplyDraft('');
    setConfirmCleanup(null);
    setRatingError(null);
    setNotifyError(null);
    setHoverRating(null);
    try {
      // Opening marks the thread read via POST; GET stays a pure read.
      const res = await fetch(`${base}/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'mark_read' }),
      });
      const data = await readJson(res);
      const thread = data.thread as ThreadDetail | undefined;
      if (thread) {
        setDetail(thread);
        setThreads((current) =>
          current.map((t) => (t.id === id ? { ...t, unreadForViewer: 0 } : t)),
        );
      }
    } catch {
      setLoadError('This conversation could not be loaded.');
    } finally {
      setDetailLoading(false);
      mutationsInFlightRef.current = Math.max(0, mutationsInFlightRef.current - 1);
    }
  }

  function applyReturnedThread(returned: ThreadDetail, mergeList: boolean) {
    setDetail(returned);
    setSelectedId(returned.id);
    if (mergeList) {
      setThreads((current) => {
        const rest = current.filter((t) => t.id !== returned.id);
        return [
          {
            id: returned.id,
            subject: returned.subject,
            source: returned.source,
            failureContext: returned.failureContext,
            status: returned.status,
            createdAt: returned.createdAt,
            updatedAt: returned.updatedAt,
            lastMessageAt: returned.lastMessageAt,
            lastMessagePreview: returned.lastMessagePreview,
            lastSenderRole: returned.lastSenderRole,
            unreadForViewer: 0,
            rating: returned.rating ?? null,
            notifyOnReply: returned.notifyOnReply ?? false,
            userMessagesSinceAdminReply: returned.userMessagesSinceAdminReply ?? 0,
            userName: returned.userName,
            userUsername: returned.userUsername,
            userDisplayUsername: returned.userDisplayUsername,
            userEmail: returned.userEmail,
          },
          ...rest,
        ];
      });
    }
  }

  async function sendNew(draft: string) {
    mutationsInFlightRef.current += 1;
    try {
    const res = await fetch(base, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ body: draft }),
    });
    const data = await readJson(res);
    const thread = data.thread as ThreadDetail | undefined;
    if (!thread) throw new Error('Message sent but could not be loaded. It is saved in your inbox.');
    setComposingNew(false);
    applyReturnedThread(thread, true);
    } finally {
      mutationsInFlightRef.current = Math.max(0, mutationsInFlightRef.current - 1);
    }
  }

  async function sendReply(draft: string) {
    if (!selectedId) return;
    mutationsInFlightRef.current += 1;
    try {
    const res = await fetch(`${base}/${selectedId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ body: draft }),
    });
    const data = await readJson(res);
    const thread = data.thread as ThreadDetail | undefined;
    if (!thread) throw new Error('Message sent but could not be loaded. Refresh to see it.');
    applyReturnedThread(thread, true);
    } finally {
      mutationsInFlightRef.current = Math.max(0, mutationsInFlightRef.current - 1);
    }
  }

  async function postThreadAction(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    if (!detail) throw new Error('No thread selected.');
    const res = await fetch(`${base}/${detail.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    return readJson(res);
  }

  async function doStatus(action: 'resolve' | 'reopen' | 'investigating') {
    if (!detail || statusBusy) return;
    setStatusBusy(true);
    mutationsInFlightRef.current += 1;
    try {
      const data = await postThreadAction({ action });
      const thread = data.thread as ThreadDetail | undefined;
      if (thread) applyReturnedThread(thread, true);
      setConfirmCleanup(null);
    } catch {
      setLoadError('Status could not be updated.');
    } finally {
      setStatusBusy(false);
      mutationsInFlightRef.current = Math.max(0, mutationsInFlightRef.current - 1);
    }
  }

  async function doCleanup(kind: 'clear' | 'delete') {
    if (!detail || cleanupBusy || detail.status !== 'resolved') return;
    setCleanupBusy(true);
    mutationsInFlightRef.current += 1;
    try {
      const data = await postThreadAction({ action: kind === 'clear' ? 'clear_history' : 'delete_thread' });
      if (kind === 'delete') {
        const deletedId = detail.id;
        setThreads((current) => current.filter((t) => t.id !== deletedId));
        setDetail(null);
        setSelectedId(null);
      } else {
        const thread = data.thread as ThreadDetail | undefined;
        if (thread) applyReturnedThread(thread, true);
      }
      setConfirmCleanup(null);
    } catch {
      setLoadError(kind === 'clear' ? 'History could not be cleared.' : 'Thread could not be deleted.');
    } finally {
      setCleanupBusy(false);
      mutationsInFlightRef.current = Math.max(0, mutationsInFlightRef.current - 1);
    }
  }

  async function submitRating(stars: number) {
    if (!detail || ratingBusy || detail.rating || detail.status !== 'resolved') return;
    setRatingBusy(true);
    mutationsInFlightRef.current += 1;
    setRatingError(null);
    try {
      const data = await postThreadAction({ action: 'rate', rating: stars });
      const thread = data.thread as ThreadDetail | undefined;
      if (!thread) throw new Error('Rating saved but could not be loaded.');
      applyReturnedThread(thread, true);
    } catch (error) {
      setRatingError(error instanceof Error && error.message ? error.message : 'Rating could not be saved.');
    } finally {
      setRatingBusy(false);
      mutationsInFlightRef.current = Math.max(0, mutationsInFlightRef.current - 1);
    }
  }

  async function toggleNotify(next: boolean) {
    if (!detail || notifyBusy || isAdmin) return;
    setNotifyBusy(true);
    mutationsInFlightRef.current += 1;
    setNotifyError(null);
    try {
      const data = await postThreadAction({ action: 'notify', notify: next });
      const thread = data.thread as ThreadDetail | undefined;
      if (!thread) throw new Error('Notification setting could not be saved.');
      applyReturnedThread(thread, true);
    } catch (error) {
      setNotifyError(error instanceof Error && error.message ? error.message : 'Notification setting could not be saved.');
    } finally {
      setNotifyBusy(false);
      mutationsInFlightRef.current = Math.max(0, mutationsInFlightRef.current - 1);
    }
  }

  const peerName = (thread: ThreadSummary): string =>
    isAdmin
      ? thread.userName ?? thread.userEmail ?? 'Deleted account'
      : 'intCP support';

  const detailPeerName = detail ? peerName(detail) : '';

  function renderAvatar(role: 'user' | 'admin' | null, name: string) {
    if (!isAdmin && role === 'admin') {
      return (
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"
        >
          <LifeBuoy size={16} />
        </span>
      );
    }
    return (
      <span
        aria-hidden="true"
        className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline bg-canvas-parchment text-[11px] font-semibold text-ink-muted-80"
      >
        {initials(name)}
      </span>
    );
  }

  const adminStatusBtn =
    'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-pill border border-hairline bg-surface-pearl px-3 text-xs font-medium text-ink transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60';
  const dangerBtn =
    'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-pill border border-red-300 bg-red-500/10 px-3 text-xs font-semibold text-red-700 transition-colors hover:border-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/40 disabled:opacity-60 dark:text-red-300';

  return (
    <section aria-label={isAdmin ? 'Message inbox' : 'Inbox'} className="docs-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="m-0 flex items-center gap-2 text-[22px] font-semibold tracking-tight text-ink">
            {isAdmin ? 'Message inbox' : 'Inbox'}
            {unreadTotal > 0 ? (
              <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-xs font-semibold text-white">
                {unreadTotal}
              </span>
            ) : null}
          </h2>
          <p className="m-0 mt-1 text-sm leading-relaxed text-ink-muted-80">
            {isAdmin
              ? 'Every support thread, newest first. Opening a thread marks it read for you.'
              : 'Write to us here about anything on intCP - replies land in this inbox.'}
          </p>
        </div>
        {!isAdmin ? (
          <button
            type="button"
            onClick={() => setComposingNew((open) => !open)}
            aria-expanded={composingNew}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-pill bg-primary px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <MailPlus size={15} aria-hidden="true" />
            Write to us
          </button>
        ) : null}
      </div>

      {!isAdmin && composingNew ? (
        <div className="mt-4 rounded-2xl border border-hairline bg-canvas-parchment/50 p-3 sm:p-4">
          <p className="m-0 mb-2 text-sm font-medium text-ink">New message to intCP support</p>
          <GhostComposer
            value={newDraft}
            onChange={setNewDraft}
            onSend={sendNew}
            suggestions={USER_SUGGESTIONS}
            placeholder="Write to us…"
            ariaLabel="New message to intCP support"
            sendLabel="Send message"
            autoFocus
          />
          <button
            type="button"
            onClick={() => setComposingNew(false)}
            className="mt-1 rounded text-xs font-medium text-ink-muted-80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            Cancel
          </button>
        </div>
      ) : null}

      {loadError ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-canvas-parchment/60 px-4 py-3 text-sm text-ink-muted-80">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadList()}
            className="inline-flex items-center gap-1 rounded-pill border border-hairline bg-surface-pearl px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <RotateCcw size={13} aria-hidden="true" /> Try again
          </button>
        </div>
      ) : null}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)]">
        <div
          aria-label={isAdmin ? 'Support threads' : 'Your conversations'}
          className={selectedId ? 'hidden min-w-0 lg:block' : 'min-w-0'}
        >
          {loading ? (
            <div aria-busy="true" className="flex flex-col gap-2">
              <p role="status" className="sr-only">Loading messages…</p>
              {[0, 1].map((index) => (
                <div key={index} aria-hidden="true" className="h-[68px] animate-pulse rounded-xl border border-hairline bg-surface-pearl" />
              ))}
            </div>
          ) : threads.length === 0 ? (
            <div className="rounded-xl border border-dashed border-hairline px-4 py-8 text-center">
              <p className="m-0 text-sm font-semibold text-ink">
                {isAdmin ? 'No support messages yet' : 'No messages yet'}
              </p>
              <p className="mx-auto mt-1 max-w-[420px] text-sm leading-relaxed text-ink-muted-80">
                {isAdmin
                  ? 'When a signed-in user writes to support, their thread appears here.'
                  : 'Questions, issues, anything - press “Write to us” and it will be here, with our reply.'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 lg:max-h-[720px] lg:overflow-y-auto lg:pr-1">
              {threads.map((thread) => {
                const name = peerName(thread);
                const selected = thread.id === selectedId;
                const unread = thread.unreadForViewer > 0;
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => void openThread(thread.id)}
                    aria-current={selected ? 'true' : undefined}
                    className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
                      selected
                        ? 'border-primary/60 bg-primary/10'
                        : 'border-hairline bg-surface-pearl hover:border-primary/50'
                    }`}
                  >
                    {renderAvatar(isAdmin ? 'user' : 'admin', name)}
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className={`min-w-0 truncate text-sm ${unread ? 'font-semibold text-ink' : 'font-medium text-ink'}`}>
                          {thread.subject}
                        </span>
                        <span className="ml-auto shrink-0 text-[11px] text-ink-muted-80">
                          {fmtShort(thread.lastMessageAt ?? thread.updatedAt)}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-ink-muted-80">
                        <span className="font-medium">{name}</span>
                        {isAdmin && thread.userEmail ? (
                          <span className="text-ink-muted-80"> · {thread.userEmail}</span>
                        ) : null}
                        {thread.lastMessagePreview ? (
                          <span> — {thread.lastMessagePreview}</span>
                        ) : null}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={thread.status} />
                      {!isAdmin && thread.notifyOnReply ? (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary"
                          title="You will get team replies to this issue by email"
                        >
                          <Bell size={11} aria-hidden="true" fill="currentColor" />
                          <span className="sr-only">Reply emails on for this issue</span>
                        </span>
                      ) : null}
                      {thread.rating ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          <Stars value={thread.rating} size={11} />
                          {thread.rating}/5
                        </span>
                      ) : null}
                      {unread ? (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-white">
                          {thread.unreadForViewer}
                        </span>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {selectedId ? (
          <div className="overflow-hidden rounded-2xl border border-hairline lg:sticky lg:top-24">
            <div className="border-b border-hairline bg-canvas-parchment/70 px-4 py-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setDetail(null);
                }}
                className="-mt-0.5 mb-2 inline-flex items-center gap-1 rounded text-xs font-semibold text-primary transition-colors hover:text-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:hidden"
              >
                <ArrowLeft size={14} aria-hidden="true" /> All conversations
              </button>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="m-0 truncate text-base font-semibold text-ink">
                    {detail ? detail.subject : 'Conversation'}
                  </p>
                  <p className="m-0 mt-0.5 truncate text-xs text-ink-muted-80">
                    {isAdmin && detail
                      ? `${detail.userName ?? 'Deleted account'}${detail.userDisplayUsername ?? detail.userUsername ? ` (@${detail.userDisplayUsername ?? detail.userUsername})` : ''} · ${detail.userEmail ?? ''}`
                      : isAdmin
                        ? 'Support thread'
                        : 'You and intCP support'}
                  </p>
                  {detail ? (
                    <p className="m-0 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-ink-muted-80">
                      <StatusBadge status={detail.status} />
                      {detail.rating ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-ink">Rated</span>
                          <Stars value={detail.rating} size={13} />
                          <span>{detail.rating}/5</span>
                        </>
                      ) : null}
                      {isAdmin ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            Reply emails:{' '}
                            <span className="font-semibold text-ink">
                              {detail.notifyOnReply ? 'user opted in' : 'off'}
                            </span>
                          </span>
                        </>
                      ) : null}
                    </p>
                  ) : null}
                  {!isAdmin && detail ? (
                    <>
                      <p id="notify-help" className="m-0 mt-1 max-w-[420px] text-xs leading-relaxed text-ink-muted-80">
                        {detail.notifyOnReply
                          ? 'On: team replies to this issue are also emailed to you. Resolved mail is always sent.'
                          : 'Off: team replies stay here in your inbox - no reply-text email copy. Resolved mail is always sent.'}
                        {notifyBusy ? ' Saving…' : ''}
                      </p>
                      {notifyError ? (
                        <p role="alert" className="m-0 mt-1 text-xs text-red-600 dark:text-red-400">
                          {notifyError}
                        </p>
                      ) : null}
                    </>
                  ) : null}
                </div>
                {isAdmin && detail ? (
                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    {detail.status === 'investigating' ? (
                      <button type="button" onClick={() => void doStatus('reopen')} disabled={statusBusy} className={adminStatusBtn}>
                        <RotateCcw size={13} aria-hidden="true" /> Back to open
                      </button>
                    ) : detail.status !== 'resolved' ? (
                      <button type="button" onClick={() => void doStatus('investigating')} disabled={statusBusy} className={adminStatusBtn}>
                        <Search size={13} aria-hidden="true" /> Mark investigating
                      </button>
                    ) : null}
                    {detail.status !== 'resolved' ? (
                      <button type="button" onClick={() => void doStatus('resolve')} disabled={statusBusy} className={adminStatusBtn}>
                        <CheckCircle2 size={13} aria-hidden="true" /> Mark resolved
                      </button>
                    ) : (
                      <button type="button" onClick={() => void doStatus('reopen')} disabled={statusBusy} className={adminStatusBtn}>
                        <RotateCcw size={13} aria-hidden="true" /> Reopen
                      </button>
                    )}
                  </div>
                ) : !isAdmin && detail ? (
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <BellNotifyToggle
                      pressed={!!detail.notifyOnReply}
                      disabled={notifyBusy}
                      onToggle={(next) => void toggleNotify(next)}
                      describedBy="notify-help"
                    />
                  </div>
                ) : null}
              </div>
              {detail?.failureContext ? (
                <div className="mt-2.5 max-h-[340px] overflow-y-auto rounded-lg border border-hairline bg-surface-pearl px-3 py-2">
                  <p className="m-0 text-[11px] font-semibold uppercase tracking-wide text-ink-muted-48">
                    Playground failure
                  </p>
                  <p className="m-0 mt-1 whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-ink-muted-80">
                    {detail.failureContext}
                  </p>
                </div>
              ) : null}
            </div>

            {detailLoading ? (
              <p role="status" className="m-0 px-4 py-8 text-center text-sm text-ink-muted-80">
                Loading conversation…
              </p>
            ) : detail ? (
              <>
                <div
                  ref={messagesRef}
                  onScroll={(event) => {
                    const el = event.currentTarget;
                    nearBottomRef.current =
                      el.scrollHeight - el.scrollTop - el.clientHeight < 120;
                  }}
                  className="max-h-[380px] space-y-4 overflow-y-auto bg-surface-pearl px-4 py-4"
                >
                  {detail.messages.length === 0 ? (
                    <p className="m-0 py-6 text-center text-sm text-ink-muted-80">
                      History cleared. No messages in this thread.
                    </p>
                  ) : null}
                  {detail.messages.map((message) => {
                    const own = isAdmin ? message.senderRole === 'admin' : message.senderRole === 'user';
                    const displayName = own
                      ? 'You'
                      : isAdmin
                        ? message.senderName
                        : 'intCP support';
                    return (
                      <div key={message.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex min-w-0 max-w-[85%] items-start gap-2.5 ${own ? 'flex-row-reverse' : ''}`}>
                          {renderAvatar(message.senderRole, message.senderName)}
                          <div className="min-w-0">
                            <p className={`m-0 text-[12px] ${own ? 'text-right' : ''}`}>
                              <span className="font-semibold text-ink">{displayName}</span>
                              <span className="ml-2 text-[11px] text-ink-muted-80">{fmtTime(message.createdAt)}</span>
                            </p>
                            <p
                              className={`m-0 mt-1 whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed ${
                                own
                                  ? 'rounded-tr-md bg-primary text-white'
                                  : 'rounded-tl-md border border-hairline bg-canvas-parchment/60 text-ink'
                              }`}
                            >
                              {message.body}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {!isAdmin && detail.status !== 'resolved' && detail.userMessagesSinceAdminReply >= USER_MESSAGE_LIMIT ? (
                  <div role="status" className="border-t border-hairline bg-amber-500/10 px-4 py-2.5 text-sm text-ink">
                    You have sent 2 messages — waiting for our reply. You can send more once we reply.
                  </div>
                ) : !isAdmin && detail.status !== 'resolved' && detail.userMessagesSinceAdminReply === 1 ? (
                  <p className="m-0 border-t border-hairline px-4 py-2 text-xs text-ink-muted-80">
                    1 of 2 messages sent until we reply.
                  </p>
                ) : null}
                {!isAdmin && detail.status === 'resolved' ? (
                  <div className="border-t border-hairline bg-surface-pearl px-4 py-3.5">
                    <p className="m-0 text-sm font-semibold text-ink">
                      {detail.rating ? 'You rated this support' : 'How was this support?'}
                    </p>
                    <div
                      role="radiogroup"
                      aria-label="Rate your support experience"
                      className="mt-1.5 flex items-center gap-1"
                      onMouseLeave={() => setHoverRating(null)}
                    >
                      {[1, 2, 3, 4, 5].map((n) => {
                        const active = (detail.rating ?? hoverRating ?? 0) >= n;
                        return (
                          <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={detail.rating === n}
                            aria-label={`Rate ${n} star${n === 1 ? '' : 's'}`}
                            disabled={ratingBusy || !!detail.rating}
                            onMouseEnter={() => { if (!detail.rating) setHoverRating(n); }}
                            onFocus={() => { if (!detail.rating) setHoverRating(n); }}
                            onBlur={() => setHoverRating(null)}
                            onClick={() => void submitRating(n)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60"
                          >
                            <Star
                              size={22}
                              aria-hidden="true"
                              className={active ? 'text-amber-500' : 'text-ink-muted-48'}
                              fill={active ? 'currentColor' : 'none'}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <p className="m-0 mt-1 text-xs text-ink-muted-80">
                      {detail.rating
                        ? `You rated ${detail.rating} out of 5. Rating locked.`
                        : 'Tap a star to rate this support.'}
                      {ratingBusy ? ' Saving…' : ''}
                    </p>
                    {ratingError ? (
                      <p role="alert" className="m-0 mt-1 text-xs text-red-600 dark:text-red-400">
                        {ratingError}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {!isAdmin && detail.status !== 'resolved' && detail.rating ? (
                  <div className="border-t border-hairline bg-surface-pearl px-4 py-2.5">
                    <p className="m-0 flex flex-wrap items-center gap-2 text-xs text-ink-muted-80">
                      <span className="font-semibold text-ink">You rated</span>
                      <Stars value={detail.rating} size={13} />
                      <span>{detail.rating}/5</span>
                    </p>
                  </div>
                ) : null}
                {isAdmin && detail.status === 'resolved' ? (
                  <div className="border-t border-hairline bg-surface-pearl px-4 py-3.5">
                    <p className="m-0 text-sm font-semibold text-ink">Resolved thread cleanup</p>
                    <p className="m-0 mt-0.5 text-xs leading-relaxed text-ink-muted-80">
                      Clearing removes the messages but keeps this thread, its Resolved status and rating.
                      Deleting removes everything.
                    </p>
                    {confirmCleanup ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span className="text-sm text-ink">
                          {confirmCleanup === 'clear'
                            ? 'Clear all messages in this thread?'
                            : 'Permanently delete this whole thread?'}
                        </span>
                        <button
                          type="button"
                          disabled={cleanupBusy}
                          onClick={() => void doCleanup(confirmCleanup)}
                          className={confirmCleanup === 'delete' ? dangerBtn : adminStatusBtn}
                        >
                          {cleanupBusy
                            ? 'Working…'
                            : confirmCleanup === 'clear'
                              ? 'Yes, clear history'
                              : 'Yes, delete thread'}
                        </button>
                        <button type="button" disabled={cleanupBusy} onClick={() => setConfirmCleanup(null)} className={adminStatusBtn}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button type="button" onClick={() => setConfirmCleanup('clear')} className={adminStatusBtn}>
                          <Eraser size={13} aria-hidden="true" /> Clear history
                        </button>
                        <button type="button" onClick={() => setConfirmCleanup('delete')} className={dangerBtn}>
                          <Trash2 size={13} aria-hidden="true" /> Delete thread
                        </button>
                      </div>
                    )}
                  </div>
                ) : null}
                {!isAdmin && detail.status === 'resolved' ? null : (
                <div className="border-t border-hairline bg-canvas-parchment/50 p-3 sm:p-4">
                  <GhostComposer
                    key={detail.id}
                    value={replyDraft}
                    onChange={setReplyDraft}
                    onSend={sendReply}
                    suggestions={isAdmin ? ADMIN_SUGGESTIONS : USER_SUGGESTIONS}
                    placeholder={isAdmin ? `Reply to ${detailPeerName.split(' ')[0] || 'user'}…` : 'Message intCP support…'}
                    ariaLabel={isAdmin ? 'Reply to user' : 'Message intCP support'}
                    sendLabel={isAdmin ? 'Send reply' : 'Send message'}
                    enforceWordLimit={!isAdmin}
                    disabled={!isAdmin && detail.userMessagesSinceAdminReply >= USER_MESSAGE_LIMIT}
                    disabledMessage="Waiting for our reply."
                  />
                </div>
                )}
              </>
            ) : (
              <p className="m-0 px-4 py-8 text-center text-sm text-ink-muted-80">
                This conversation could not be loaded.
              </p>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
