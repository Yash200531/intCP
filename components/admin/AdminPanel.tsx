'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Ban,
  Check,
  Cookie,
  Flag,
  Mail,
  MailCheck,
  Megaphone,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import SupportInbox from '@/components/support/SupportInbox';
import type {
  AdminOverview,
  AdminUserRow,
  CampaignRow,
  AnnouncementSettings,
  AnnouncementItem,
  CookieSettings,
  FlagRow,
  WelcomeRow,
} from '@/lib/admin';

type Props = {
  ownId: string;
  ownEmail: string;
  overview: AdminOverview;
  users: AdminUserRow[];
  welcome: WelcomeRow[];
  flags: FlagRow[];
  campaigns: CampaignRow[];
  cookieSettings: CookieSettings;
  announcementSettings: AnnouncementSettings;
  audienceCount: number;
};

function fmtDate(value: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
}

const btn =
  'inline-flex h-9 items-center gap-1.5 rounded-pill border border-hairline bg-surface-pearl px-3.5 text-sm font-medium text-ink transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-wait disabled:opacity-60';
const btnDanger =
  'inline-flex h-9 items-center gap-1.5 rounded-pill border border-red-300 bg-red-50 px-3.5 text-sm font-medium text-red-800 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/40 disabled:cursor-wait disabled:opacity-60 dark:border-red-900 dark:bg-red-950 dark:text-red-200';
const inputCls =
  'h-11 w-full rounded-pill border border-hairline bg-surface-pearl px-4 text-sm text-ink placeholder:text-ink-muted-48 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
const textareaCls =
  'w-full rounded-2xl border border-hairline bg-surface-pearl px-4 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted-48 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
const sectionTitle = 'font-display text-xl font-semibold tracking-tight text-ink';
const ANNOUNCE_ITEM_MAX = 200;
const ANNOUNCE_MAX_ITEMS = 10;

async function postJson(url: string, body: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) return { ok: false, error: data.error ?? `Request failed (${res.status})` };
  return { ok: true };
}

export default function AdminPanel(props: Props) {
  const router = useRouter();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmBlockId, setConfirmBlockId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteText, setDeleteText] = useState('');
  const [sendId, setSendId] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [cookie, setCookie] = useState<CookieSettings>(props.cookieSettings);
  const [announce, setAnnounce] = useState<AnnouncementSettings>(props.announcementSettings);
  const [newAnnouncement, setNewAnnouncement] = useState('');
  const [newAnnouncementHref, setNewAnnouncementHref] = useState<AnnouncementItem['href']>(null);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return props.users;
    return props.users.filter((u) =>
      [u.name, u.email, u.username ?? '', u.displayUsername ?? ''].some((v) => v.toLowerCase().includes(q)),
    );
  }, [props.users, query]);

  async function act(key: string, run: () => Promise<{ ok: boolean; error?: string }>, doneMsg: string) {
    setBusy(key);
    const result = await run();
    setBusy(null);
    if (result.ok) {
      toast.showToast(doneMsg, 'success');
      router.refresh();
    } else {
      toast.showToast(result.error ?? 'Something went wrong', 'warning', 6000);
    }
    return result.ok;
  }

  const stats: Array<[string, number]> = [
    ['Total users', props.overview.totalUsers],
    ['Verified', props.overview.verifiedUsers],
    ['Unverified', props.overview.unverifiedUsers],
    ['Blocked', props.overview.blockedUsers],
    ['Welcome mails sent', props.overview.welcomeSent],
    ['Saved problems', props.overview.savedProblems],
    ['Active sessions', props.overview.activeSessions],
    ['Pending flags', props.overview.pendingFlags],
    ['Newsletter campaigns', props.overview.campaigns],
  ];

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-10 sm:px-6 sm:py-14">
      <header>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">intCP admin</h1>
        <p className="mt-2 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          Signed in as {props.ownEmail}. IPs below come from each user&apos;s latest session and are only visible here.
        </p>
      </header>

      <section aria-label="Overview" className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(([label, value]) => (
          <div key={label} className="docs-card p-4">
            <p className="font-display text-2xl font-semibold text-ink">{value}</p>
            <p className="mt-0.5 text-xs text-ink-muted-80">{label}</p>
          </div>
        ))}
      </section>

      <div id="inbox" className="mt-6 scroll-mt-24">
        <SupportInbox mode="admin" />
      </div>

      <section aria-label="Users" className="docs-card auth-enter mt-6 p-6 sm:p-8" id="users">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className={sectionTitle}>
            <Users size={20} aria-hidden="true" className="mr-2 inline-block" />
            Users
          </h2>
          <span className="text-sm text-ink-muted-48">{filteredUsers.length} shown</span>
        </div>
        <label className="mt-4 block max-w-[420px]">
          <span className="sr-only">Search users by name, username or email</span>
          <span className="relative block">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted-48" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, username or email…"
              className={inputCls + ' pl-10'}
              type="search"
            />
          </span>
        </label>

        <div className="mt-5 flex flex-col gap-4">
          {filteredUsers.length === 0 && <p className="text-sm text-ink-muted-80">No users match.</p>}
          {filteredUsers.map((user) => {
            const isSelf = user.id === props.ownId;
            const protectedUser = isSelf;
            return (
              <article key={user.id} className="rounded-2xl border border-hairline bg-canvas-parchment/50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      {user.name}
                      {user.username ? <span className="ml-2 font-normal text-ink-muted-80">@{user.displayUsername ?? user.username}</span> : null}
                    </p>
                    <p className="mt-0.5 break-all text-sm text-ink-muted-80">{user.email}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-medium">
                      <span className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-1 ${user.emailVerified ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'}`}>
                        {user.emailVerified ? 'Verified' : 'Unverified'}
                      </span>
                      {user.blocked && (
                        <span className="inline-flex items-center gap-1 rounded-pill bg-red-500/10 px-2.5 py-1 text-red-700 dark:text-red-300">
                          <Ban size={12} aria-hidden="true" /> Blocked
                        </span>
                      )}
                      {user.welcomeSentAt && (
                        <span className="inline-flex items-center gap-1 rounded-pill bg-primary/10 px-2.5 py-1 text-primary">
                          <MailCheck size={12} aria-hidden="true" /> Welcome sent
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!protectedUser && !user.blocked && confirmBlockId !== user.id && (
                      <button type="button" className={btn} onClick={() => setConfirmBlockId(user.id)}>
                        <Ban size={15} aria-hidden="true" /> Block
                      </button>
                    )}
                    {!protectedUser && user.blocked && (
                      <button
                        type="button"
                        className={btn}
                        disabled={busy === user.id}
                        onClick={() => void act(user.id, () => postJson(`/api/admin/users/${user.id}`, { action: 'unblock' }), 'User unblocked')}
                      >
                        <Check size={15} aria-hidden="true" /> Unblock
                      </button>
                    )}
                    {!protectedUser && deleteId !== user.id && (
                      <button
                        type="button"
                        className={btnDanger}
                        onClick={() => {
                          setDeleteId(user.id);
                          setDeleteText('');
                        }}
                      >
                        <Trash2 size={15} aria-hidden="true" /> Delete
                      </button>
                    )}
                  </div>
                </div>

                <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-xs leading-relaxed text-ink-muted-80 sm:grid-cols-2">
                  <div><dt className="inline font-semibold text-ink">Joined:</dt> {fmtDate(user.createdAt)}</div>
                  <div><dt className="inline font-semibold text-ink">Last IP:</dt> {user.lastIpAddress ?? '—'}</div>
                  <div><dt className="inline font-semibold text-ink">Last active:</dt> {fmtDate(user.lastSessionAt)}</div>
                  <div><dt className="inline font-semibold text-ink">Sessions / saves:</dt> {user.sessionCount} / {user.savedCount}</div>
                  <div><dt className="inline font-semibold text-ink">Welcome mail:</dt> {fmtDate(user.welcomeSentAt)}</div>
                  <div className="break-all"><dt className="inline font-semibold text-ink">Last device:</dt> {user.lastUserAgent ?? '—'}</div>
                  {user.blockReason && <div><dt className="inline font-semibold text-ink">Block reason:</dt> {user.blockReason}</div>}
                </dl>

                {confirmBlockId === user.id && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-surface-pearl p-3 text-sm">
                    <span>Block {user.email}? Their sessions end now and they cannot sign in or sign up again.</span>
                    <button
                      type="button"
                      className={btnDanger}
                      disabled={busy === user.id}
                      onClick={() =>
                        void act(user.id, () => postJson(`/api/admin/users/${user.id}`, { action: 'block', reason: 'Blocked by admin' }), 'User blocked').then((ok) => {
                          if (ok) setConfirmBlockId(null);
                        })
                      }
                    >
                      Yes, block
                    </button>
                    <button type="button" className={btn} onClick={() => setConfirmBlockId(null)}>Cancel</button>
                  </div>
                )}

                {deleteId === user.id && (
                  <div className="mt-3 rounded-xl border border-red-300 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950">
                    <p className="text-sm text-red-900 dark:text-red-200">
                      Delete this account permanently? Type <strong>{user.email}</strong> to confirm. Their email and username stay blocked after deletion.
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <input
                        value={deleteText}
                        onChange={(e) => setDeleteText(e.target.value)}
                        placeholder={user.email}
                        className={inputCls + ' max-w-[320px]'}
                        aria-label="Type the user email to confirm deletion"
                      />
                      <button
                        type="button"
                        className={btnDanger}
                        disabled={busy === user.id || deleteText.trim().toLowerCase() !== user.email.toLowerCase()}
                        onClick={() =>
                          void act(user.id, () => postJson(`/api/admin/users/${user.id}`, { action: 'delete', confirmEmail: deleteText }), 'User deleted').then((ok) => {
                            if (ok) setDeleteId(null);
                          })
                        }
                      >
                        <Trash2 size={15} aria-hidden="true" /> Delete permanently
                      </button>
                      <button type="button" className={btn} onClick={() => setDeleteId(null)}>Cancel</button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section aria-label="Welcome mail history" className="docs-card auth-enter mt-6 p-6 sm:p-8" id="welcome">
        <h2 className={sectionTitle}>
          <Mail size={20} aria-hidden="true" className="mr-2 inline-block" />
          Welcome mail history
        </h2>
        <p className="mt-1 text-sm text-ink-muted-80">{props.welcome.length} successful welcome sends on record.</p>
        <div className="mt-4 flex flex-col gap-2">
          {props.welcome.length === 0 && <p className="text-sm text-ink-muted-80">No welcome mails sent yet.</p>}
          {props.welcome.map((row, i) => (
            <div key={`${row.userId}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl border border-hairline bg-canvas-parchment/50 px-4 py-2.5 text-sm">
              <span className="break-all font-medium text-ink">{row.email}</span>
              <span className="text-ink-muted-80">
                {row.name ?? row.displayUsername ?? row.username ?? 'deleted account'} · {fmtDate(row.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Pending signup flags" className="docs-card auth-enter mt-6 p-6 sm:p-8" id="flags">
        <h2 className={sectionTitle}>
          <Flag size={20} aria-hidden="true" className="mr-2 inline-block" />
          Pending signup flags
        </h2>
        <div className="mt-4 flex flex-col gap-3">
          {props.flags.length === 0 && <p className="text-sm text-ink-muted-80">Nothing waiting for review.</p>}
          {props.flags.map((flag) => (
            <div key={flag.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-canvas-parchment/50 px-4 py-3 text-sm">
              <div>
                <p className="font-medium text-ink">
                  {flag.email ?? '—'} {flag.username ? <span className="font-normal text-ink-muted-80">@{flag.username}</span> : null}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted-80">Score {flag.score} · {flag.reasons} · {fmtDate(flag.createdAt)}</p>
              </div>
              <button
                type="button"
                className={btn}
                disabled={busy === flag.id}
                onClick={() => void act(flag.id, () => postJson(`/api/admin/flags/${flag.id}`, {}), 'Flag marked reviewed')}
              >
                <Check size={15} aria-hidden="true" /> Mark reviewed
              </button>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Newsletter" className="docs-card auth-enter mt-6 p-6 sm:p-8" id="newsletter">
        <h2 className={sectionTitle}>
          <MailCheck size={20} aria-hidden="true" className="mr-2 inline-block" />
          Newsletter
        </h2>
        <p className="mt-1 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          Audience: {props.audienceCount} verified users (admins and blocked accounts excluded). Sends are capped at 200 per
          campaign and every recipient is recorded. There is no per-user newsletter opt-in switch yet — do not send marketing
          mail to people who did not agree to it; replies with “Unsubscribe” land at help@intcp.online.
        </p>
        <form
          className="mt-4 flex max-w-[640px] flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              'create-campaign',
              async () => {
                const res = await fetch('/api/admin/newsletter', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  credentials: 'same-origin',
                  body: JSON.stringify({ subject, bodyText }),
                });
                const data = (await res.json().catch(() => ({}))) as { error?: string };
                if (!res.ok) return { ok: false, error: data.error ?? 'Could not create draft' };
                setSubject('');
                setBodyText('');
                return { ok: true };
              },
              'Newsletter draft created',
            );
          }}
        >
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className={inputCls} maxLength={200} required aria-label="Newsletter subject" />
          <textarea value={bodyText} onChange={(e) => setBodyText(e.target.value)} placeholder={'Message…\n\nPlain text is sent as-is, with the intCP footer added for you.'} className={textareaCls + ' min-h-[140px]'} maxLength={20000} required aria-label="Newsletter message" />
          <div>
            <button type="submit" className={btn} disabled={busy === 'create-campaign'}>
              <Mail size={15} aria-hidden="true" /> Save as draft
            </button>
          </div>
        </form>

        <div className="mt-5 flex flex-col gap-3">
          {props.campaigns.length === 0 && <p className="text-sm text-ink-muted-80">No campaigns yet.</p>}
          {props.campaigns.map((c) => (
            <div key={c.id} className="rounded-xl border border-hairline bg-canvas-parchment/50 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-ink">{c.subject}</p>
                  <p className="mt-0.5 text-xs text-ink-muted-80">
                    {c.status} · drafted {fmtDate(c.createdAt)}
                    {c.sentAt ? ` · sent ${fmtDate(c.sentAt)}` : ''}
                    {c.recipientCount > 0 ? ` · ${c.sentCount} sent, ${c.failedCount} failed of ${c.recipientCount}` : ''}
                  </p>
                </div>
                {c.status === 'draft' && sendId !== c.id && (
                  <button type="button" className={btn} onClick={() => setSendId(c.id)}>
                    <MailCheck size={15} aria-hidden="true" /> Send…
                  </button>
                )}
              </div>
              {sendId === c.id && (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-surface-pearl p-3 text-sm">
                  <span>Send “{c.subject}” to {props.audienceCount} verified users now? A sent campaign cannot be resent.</span>
                  <button
                    type="button"
                    className={btn}
                    disabled={busy === c.id}
                    onClick={() =>
                      void act(c.id, () => postJson(`/api/admin/newsletter/${c.id}/send`, {}), 'Newsletter sending finished').then((ok) => {
                        if (ok) setSendId(null);
                      })
                    }
                  >
                    <MailCheck size={15} aria-hidden="true" /> Yes, send it
                  </button>
                  <button type="button" className={btn} onClick={() => setSendId(null)}>Cancel</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Cookie banner" className="docs-card auth-enter mt-6 p-6 sm:p-8" id="cookies">
        <h2 className={sectionTitle}>
          <Cookie size={20} aria-hidden="true" className="mr-2 inline-block" />
          Cookie banner
        </h2>
        <p className="mt-1 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          Essential cookies keep users signed in and cannot be switched off. The banner choice is saved on each visitor&apos;s
          device. Visitors can reopen it any time from “Cookie settings” in the footer.
        </p>
        <form
          className="mt-4 flex max-w-[640px] flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              'cookie-save',
              async () => {
                const res = await fetch('/api/admin/cookie-settings', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  credentials: 'same-origin',
                  body: JSON.stringify(cookie),
                });
                const data = (await res.json().catch(() => ({}))) as { error?: string; cookieSettings?: CookieSettings };
                if (!res.ok) return { ok: false, error: data.error ?? 'Could not save cookie settings' };
                if (data.cookieSettings) setCookie(data.cookieSettings);
                return { ok: true };
              },
              'Cookie banner settings saved',
            );
          }}
        >
          <label className="flex items-center gap-2 text-sm font-medium text-ink">
            <input type="checkbox" checked={cookie.enabled} onChange={(e) => setCookie({ ...cookie, enabled: e.target.checked })} className="h-4 w-4" />
            Show the cookie banner to visitors
          </label>
          <input value={cookie.title} onChange={(e) => setCookie({ ...cookie, title: e.target.value })} placeholder="Title" className={inputCls} maxLength={120} aria-label="Banner title" />
          <textarea value={cookie.message} onChange={(e) => setCookie({ ...cookie, message: e.target.value })} placeholder="Message shown in the banner" className={textareaCls + ' min-h-[90px]'} maxLength={1000} aria-label="Banner message" />
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={cookie.acceptLabel} onChange={(e) => setCookie({ ...cookie, acceptLabel: e.target.value })} placeholder="Accept button label" className={inputCls} maxLength={60} aria-label="Accept button label" />
            <input value={cookie.essentialLabel} onChange={(e) => setCookie({ ...cookie, essentialLabel: e.target.value })} placeholder="Essential-only button label" className={inputCls} maxLength={60} aria-label="Essential-only button label" />
          </div>
          <div>
            <button type="submit" className={btn} disabled={busy === 'cookie-save'}>
              <ShieldAlert size={15} aria-hidden="true" /> Save banner settings
            </button>
          </div>
        </form>
      </section>

      <section aria-label="Announcement banner" className="docs-card auth-enter mt-6 p-6 sm:p-8" id="announcements">
        <h2 className={sectionTitle}>
          <Megaphone size={20} aria-hidden="true" className="mr-2 inline-block" />
          Announcement banner
        </h2>
        <p className="mt-1 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          Shown in the header announcement box for signed-in users. The welcome message is pinned on top and
          announcements below it rotate in a loop (Manim, Playground, then your custom message). Edit any
          announcement text here, and an announcement can link to Manim or Playground — pick its destination
          below; no other links are allowed. Signed-in users pick up edits automatically within a minute —
          no reload needed.
        </p>
        <form
          className="mt-4 flex max-w-[640px] flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              'announce-save',
              async () => {
                const res = await fetch('/api/admin/announcement-settings', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  credentials: 'same-origin',
                  body: JSON.stringify({
                    enabled: announce.enabled,
                    welcomeText: announce.welcomeText,
                    announcements: announce.announcements,
                  }),
                });
                const data = (await res.json().catch(() => ({}))) as { error?: string; announcementSettings?: AnnouncementSettings };
                if (!res.ok) return { ok: false, error: data.error ?? 'Could not save announcement banner' };
                if (data.announcementSettings) setAnnounce(data.announcementSettings);
                return { ok: true };
              },
              'Announcement banner saved',
            );
          }}
        >
          <label className="flex items-center gap-2 text-sm font-medium text-ink">
            <input type="checkbox" checked={announce.enabled} onChange={(e) => setAnnounce({ ...announce, enabled: e.target.checked })} className="h-4 w-4" />
            Show announcements to signed-in users
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
            Welcome message
            <textarea value={announce.welcomeText} onChange={(e) => setAnnounce({ ...announce, welcomeText: e.target.value })} placeholder="Welcome message shown to every visitor" className={textareaCls + ' min-h-[64px]'} maxLength={ANNOUNCE_ITEM_MAX} aria-label="Welcome message" />
            <span className="text-xs font-normal text-ink-muted-80">{announce.welcomeText.length}/{ANNOUNCE_ITEM_MAX}</span>
          </label>
          <div className="flex flex-col gap-2">
            <p className="m-0 text-sm font-medium text-ink">Announcements ({announce.announcements.length}/{ANNOUNCE_MAX_ITEMS})</p>
            {announce.announcements.length === 0 && <p className="m-0 text-sm text-ink-muted-80">No announcements yet — visitors only see the welcome message.</p>}
            {announce.announcements.map((item, i) => (
              <div key={`announcement-${i}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-canvas-parchment/50 px-4 py-2.5">
                <input
                  value={item.text}
                  onChange={(e) =>
                    setAnnounce({
                      ...announce,
                      announcements: announce.announcements.map((a, j) =>
                        j === i ? { ...a, text: e.target.value } : a,
                      ),
                    })
                  }
                  maxLength={ANNOUNCE_ITEM_MAX}
                  aria-label={`Text for announcement ${i + 1}`}
                  className={inputCls + ' h-9 min-w-0 flex-1'}
                />
                <select
                  value={item.href ?? ''}
                  onChange={(e) =>
                    setAnnounce({
                      ...announce,
                      announcements: announce.announcements.map((a, j) =>
                        j === i
                          ? { ...a, href: e.target.value === '/manim' || e.target.value === '/playground' ? e.target.value : null }
                          : a,
                      ),
                    })
                  }
                  aria-label={`Destination for announcement ${i + 1}`}
                  className="h-9 shrink-0 rounded-pill border border-hairline bg-surface-pearl px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <option value="">No link</option>
                  <option value="/manim">Manim (/manim)</option>
                  <option value="/playground">Playground (/playground)</option>
                </select>
                <button
                  type="button"
                  className={btnDanger + ' shrink-0'}
                  onClick={() => setAnnounce({ ...announce, announcements: announce.announcements.filter((_, j) => j !== i) })}
                  aria-label={`Remove announcement ${i + 1}`}
                >
                  <Trash2 size={15} aria-hidden="true" /> Remove
                </button>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={newAnnouncement}
                onChange={(e) => setNewAnnouncement(e.target.value)}
                placeholder="New announcement text"
                className={inputCls + ' max-w-[420px] flex-1'}
                maxLength={ANNOUNCE_ITEM_MAX}
                aria-label="New announcement"
              />
              <select
                value={newAnnouncementHref ?? ''}
                onChange={(e) =>
                  setNewAnnouncementHref(
                    e.target.value === '/manim' || e.target.value === '/playground' ? e.target.value : null,
                  )
                }
                aria-label="New announcement destination"
                className="h-11 shrink-0 rounded-pill border border-hairline bg-surface-pearl px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <option value="">No link</option>
                <option value="/manim">Manim (/manim)</option>
                <option value="/playground">Playground (/playground)</option>
              </select>
              <button
                type="button"
                className={btn}
                disabled={!newAnnouncement.trim() || announce.announcements.length >= ANNOUNCE_MAX_ITEMS}
                onClick={() => {
                  const text = newAnnouncement.trim();
                  if (!text) return;
                  setAnnounce({
                    ...announce,
                    announcements: [...announce.announcements, { text, href: newAnnouncementHref }].slice(0, ANNOUNCE_MAX_ITEMS),
                  });
                  setNewAnnouncement('');
                  setNewAnnouncementHref(null);
                }}
              >
                Add announcement
              </button>
            </div>
          </div>
          <div>
            <button type="submit" className={btn} disabled={busy === 'announce-save'}>
              <Megaphone size={15} aria-hidden="true" /> Save announcement banner
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
