import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { dbPool } from "./db";
import { sendSupportNoticeMail, siteBaseUrl } from "./mail";
import {
  SUPPORT_MESSAGE_MAX_CHARS,
  SUPPORT_MESSAGE_MAX_WORDS,
} from "./support-message-limit";

/**
 * Server-only two-way support inbox (Yours panel for the user, /admin
 * Message Inbox for the owner).
 *
 * One row per conversation thread in "supportThread", messages in
 * "supportMessage" (reviewed DDL: db/support-schema.sql). Tables are
 * created if missing on first use - the same belt-and-braces pattern as
 * lib/saved-problems.ts and lib/admin.ts - so the production deploy
 * applies them idempotently without a separate migration step.
 *
 * Ownership: a thread belongs to exactly one user. The API routes key
 * the user id off the verified Better Auth session (never the body),
 * and single-thread reads 404 for anyone who is neither the owner nor
 * an admin, so thread ids are never enumerable across accounts.
 *
 * Notices: the inbox row is always saved first. Each user message then
 * sends an issue-notice email to the owner (yashsendit@gmail.com, as
 * Yash asked) and each admin reply emails the user only when that
 * thread's owner has turned on its bell ("notifyOnReply", default
 * off, owner-set per thread) - both best-effort through
 * sendSupportNoticeMail, so a mail failure never loses the message
 * or fails the send. With the bell off no reply-text copy email is
 * sent at all; the generic resolved mail on resolve still always
 * goes out. Admin replies are always visible in the user's inbox
 * regardless.
 *
 * Safety: plain text only (the UI renders it as text, never HTML),
 * user bodies capped at SUPPORT_MESSAGE_MAX_WORDS (75 words per
 * message, shared with the composer UI in
 * lib/support-message-limit.ts) plus the pre-existing
 * SUPPORT_MESSAGE_MAX_CHARS (4000) hard body-size sanity cap, so
 * one giant token cannot bypass the word limit; admin replies
 * are unlimited (no word or character cap); failure context
 * capped at 12000 chars (playground-failure reports auto-attach the
 * ran code, stdin, output/error, timings and browser/device info so
 * support can reproduce the failure); open threads are capped by
 * source at 2 general/yours plus 3 playground-failure (5 total per
 * user), and a per-sender
 * send cap (30 messages/hour) reusing the count-based
 * guard pattern from lib/auth-guard.ts. Send paths run inside one
 * transaction holding a per-sender advisory lock (plus a row lock on
 * the thread), so the count checks and the insert are atomic - parallel
 * requests from one account cannot slip past the 2-message or 30/hour
 * caps, and admin resolve/clear/delete cannot race a user post.
 */

export const SUPPORT_NOTICE_EMAIL = "yashsendit@gmail.com";
const MAX_BODY_CHARS = SUPPORT_MESSAGE_MAX_CHARS;
const MAX_BODY_WORDS = SUPPORT_MESSAGE_MAX_WORDS;
// Playground failure reports auto-attach code/stdin/output, so the
// context cap is roomy; the playground client clips each section
// well below it and this server slice stays the hard backstop.
const MAX_FAILURE_CONTEXT_CHARS = 12_000;
const MAX_MESSAGES_PER_HOUR = 30;
// Anti-abuse: at most this many user messages per thread since the last
// admin reply (the opening message counts as the first). Enforced here
// server-side; the composer mirror in SupportInbox only reflects it.
export const USER_MESSAGE_LIMIT = 2;
// Open-thread caps by source: at most 2 general/yours threads and
// 3 playground-failure report threads per user at once (5 total).
// Each thread keeps its own 2-message allowance at 75 words per
// user message (fresh 2 after an admin reply; admin replies are
// unlimited), so at most 10 user messages across all open threads.
// Resolving a thread frees its slot in its source cap.
export const MAX_OPEN_GENERAL_SUPPORT_THREADS = 2;
export const MAX_OPEN_PLAYGROUND_REPORTS = 3;
export const MAX_OPEN_SUPPORT_THREADS =
  MAX_OPEN_GENERAL_SUPPORT_THREADS + MAX_OPEN_PLAYGROUND_REPORTS;
const PREVIEW_CHARS = 140;

export class SupportError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

let ensurePromise: Promise<void> | null = null;

export function ensureSupportTables(): Promise<void> {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      await dbPool.query(
        'create table if not exists "supportThread" ("id" text not null primary key, "userId" text not null references "user"("id") on delete cascade, "subject" text not null, "source" text, "failureContext" text, "status" text not null default \'open\', "userReadAt" timestamptz, "adminReadAt" timestamptz, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null)',
      );
      await dbPool.query(
        'alter table "supportThread" add column if not exists "rating" integer',
      );
      await dbPool.query(
        'alter table "supportThread" add column if not exists "notifyOnReply" boolean not null default false',
      );
      await dbPool.query(
        'create table if not exists "supportMessage" ("id" text not null primary key, "threadId" text not null references "supportThread"("id") on delete cascade, "senderUserId" text references "user"("id") on delete set null, "senderRole" text not null, "body" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null)',
      );
      await dbPool.query(
        'create index if not exists "supportThread_userId_updatedAt_idx" on "supportThread" ("userId", "updatedAt")',
      );
      await dbPool.query(
        'create index if not exists "supportThread_status_updatedAt_idx" on "supportThread" ("status", "updatedAt")',
      );
      await dbPool.query(
        'create index if not exists "supportMessage_threadId_createdAt_idx" on "supportMessage" ("threadId", "createdAt")',
      );
      await dbPool.query(
        'create index if not exists "supportMessage_senderUserId_createdAt_idx" on "supportMessage" ("senderUserId", "createdAt")',
      );
    })().catch((error) => {
      ensurePromise = null;
      throw error;
    });
  }
  return ensurePromise;
}

/* ---------------- shapes shared with the client ---------------- */

export interface SupportMessageView {
  id: string;
  senderRole: "user" | "admin";
  senderName: string;
  body: string;
  createdAt: string;
}

export interface SupportThreadSummary {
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
  // Owner star feedback once resolved (1-5), null until rated.
  rating: number | null;
  // Owner bell opt-in for this thread (default off): when true, team
  // reply/resolution copy emails carrying the reply text are emailed
  // to the thread owner; when false no such copy is sent (the generic
  // resolved mail still always goes out on resolve).
  notifyOnReply: boolean;
  // User messages sent since the last admin reply in this thread;
  // drives the 2-message limit state in the user composer.
  userMessagesSinceAdminReply: number;
  // Admin list only: who wrote in.
  userName: string | null;
  userUsername: string | null;
  userDisplayUsername: string | null;
  userEmail: string | null;
}

export interface SupportThreadDetail extends SupportThreadSummary {
  messages: SupportMessageView[];
}

function iso(value: unknown): string | null {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function strOrNull(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function notifyOrFalse(value: unknown): boolean {
  return value === true || value === "true";
}

function ratingOrNull(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
}

function cleanBody(raw: unknown, applyLimit = true): string {
  if (typeof raw !== "string") throw new SupportError("Message text is required.");
  const body = raw.trim();
  if (!body) throw new SupportError("Message text is required.");
  // User messages only: admin replies have no limit at all.
  if (applyLimit) {
    const wordCount = body.split(/\s+/).filter(Boolean).length;
    if (wordCount > MAX_BODY_WORDS) {
      throw new SupportError(
        `Message is too long. Please keep it to ${MAX_BODY_WORDS} words or less.`,
      );
    }
    if (body.length > MAX_BODY_CHARS) {
      throw new SupportError(
        `Message is too long. Please keep it to ${MAX_BODY_CHARS} characters or less.`,
      );
    }
  }
  return body;
}

function cleanContext(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return trimmed.length > MAX_FAILURE_CONTEXT_CHARS
    ? trimmed.slice(0, MAX_FAILURE_CONTEXT_CHARS)
    : trimmed;
}

function cleanSource(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, 60);
}

function defaultSubject(body: string, source: string | null): string {
  if (source === "playground-failure") return "Playground issue";
  const firstLine = body.split("\n")[0].trim();
  const subject = firstLine.length > 60 ? firstLine.slice(0, 57) + "..." : firstLine;
  return subject || "Support message";
}

type DbClient = PoolClient;

// Serialize all sends from one account: taken (inside the send
// transaction) before the count checks, mirroring lib/auth-guard.ts.
async function lockSupportSender(client: DbClient, userId: string): Promise<void> {
  await client.query("select pg_advisory_xact_lock(hashtext($1))", [
    "intcp-support-send:" + userId,
  ]);
}

async function enforceSendCap(client: DbClient, senderUserId: string): Promise<void> {
  const result = await client.query(
    'select count(*)::int as count from "supportMessage" where "senderUserId" = $1 and "createdAt" > now() - interval \'1 hour\'',
    [senderUserId],
  );
  const count = Number(result.rows[0]?.count ?? 0);
  if (count >= MAX_MESSAGES_PER_HOUR) {
    throw new SupportError(
      "You have sent a lot of messages this hour. Please wait a bit and try again.",
      429,
    );
  }
}

async function countUserMessagesSinceAdminReply(client: DbClient, threadId: string): Promise<number> {
  const result = await client.query(
    `select count(*)::int as count from "supportMessage" um
     where um."threadId" = $1 and um."senderRole" = 'user'
       and um."createdAt" > coalesce((
         select max(am."createdAt") from "supportMessage" am
         where am."threadId" = $1 and am."senderRole" = 'admin'
       ), '-infinity'::timestamptz)`,
    [threadId],
  );
  return Number(result.rows[0]?.count ?? 0);
}

async function enforceUserMessageLimit(client: DbClient, threadId: string): Promise<void> {
  const count = await countUserMessagesSinceAdminReply(client, threadId);
  if (count >= USER_MESSAGE_LIMIT) {
    throw new SupportError(
      "You've sent 2 messages while waiting for our reply. Please wait for our reply before sending more.",
      429,
    );
  }
}

async function enforceOpenThreadCaps(
  client: DbClient,
  userId: string,
  source: string | null,
): Promise<void> {
  const result = await client.query(
    `select
       count(*)::int as total,
       count(*) filter (where source = 'playground-failure')::int as playground,
       count(*) filter (where coalesce(source, '') <> 'playground-failure')::int as general
     from "supportThread"
     where "userId" = $1 and status <> 'resolved'`,
    [userId],
  );
  const row = (result.rows[0] ?? {}) as Record<string, unknown>;
  const total = Number(row.total ?? 0);
  const playground = Number(row.playground ?? 0);
  const general = Number(row.general ?? 0);
  if (source === "playground-failure" && playground >= MAX_OPEN_PLAYGROUND_REPORTS) {
    throw new SupportError(
      "You already have 3 open playground reports. Please wait for replies in your inbox before sending another playground report.",
      429,
    );
  }
  if (source !== "playground-failure" && general >= MAX_OPEN_GENERAL_SUPPORT_THREADS) {
    throw new SupportError(
      "You already have 2 open support threads. Please wait for replies in your inbox before starting another one.",
      429,
    );
  }
  if (total >= MAX_OPEN_SUPPORT_THREADS) {
    throw new SupportError(
      "You already have 5 open support threads. Please wait for replies in your inbox before starting another one.",
      429,
    );
  }
}

// role/readColumn are code-controlled literals chosen by the two callers
// below (never user input), so inlining them is safe.
function summarySelect(otherRole: "user" | "admin", readColumn: "userReadAt" | "adminReadAt"): string {
  return `
  t.id, t.subject, t.source, t."failureContext", t.status, t.rating, t."notifyOnReply",
  t."createdAt", t."updatedAt",
  last."createdAt" as "lastMessageAt",
  last.body as "lastMessageBody",
  last."senderRole" as "lastSenderRole",
  u.name as "userName", u.username as "userUsername",
  u."displayUsername" as "userDisplayUsername", u.email as "userEmail",
  coalesce((
    select count(*)::int from "supportMessage" m
    where m."threadId" = t.id and m."senderRole" = '${otherRole}'
      and (t."${readColumn}" is null or m."createdAt" > t."${readColumn}")
  ), 0) as "unreadForViewer",
  coalesce((
    select count(*)::int from "supportMessage" um
    where um."threadId" = t.id and um."senderRole" = 'user'
      and um."createdAt" > coalesce((
        select max(am."createdAt") from "supportMessage" am
        where am."threadId" = t.id and am."senderRole" = 'admin'
      ), '-infinity'::timestamptz)
  ), 0) as "userMessagesSinceAdminReply"`;
}

function toSummary(row: Record<string, unknown>, withUser: boolean): SupportThreadSummary {
  const previewRaw = strOrNull(row.lastMessageBody);
  return {
    id: String(row.id),
    subject: String(row.subject ?? "Support message"),
    source: strOrNull(row.source),
    failureContext: strOrNull(row.failureContext),
    status: String(row.status ?? "open"),
    createdAt: iso(row.createdAt) ?? "",
    updatedAt: iso(row.updatedAt) ?? "",
    lastMessageAt: iso(row.lastMessageAt),
    lastMessagePreview: previewRaw
      ? previewRaw.length > PREVIEW_CHARS
        ? previewRaw.slice(0, PREVIEW_CHARS - 1) + "..."
        : previewRaw
      : null,
    lastSenderRole: strOrNull(row.lastSenderRole),
    unreadForViewer: Number(row.unreadForViewer ?? 0),
    rating: ratingOrNull(row.rating),
    notifyOnReply: notifyOrFalse(row.notifyOnReply),
    userMessagesSinceAdminReply: Number(row.userMessagesSinceAdminReply ?? 0),
    userName: withUser ? strOrNull(row.userName) : null,
    userUsername: withUser ? strOrNull(row.userUsername) : null,
    userDisplayUsername: withUser ? strOrNull(row.userDisplayUsername) : null,
    userEmail: withUser ? strOrNull(row.userEmail) : null,
  };
}

const LAST_MESSAGE_JOIN = `
  left join lateral (
    select body, "senderRole", "createdAt" from "supportMessage" m
    where m."threadId" = t.id order by m."createdAt" desc limit 1
  ) last on true`;

export async function listUserThreads(userId: string): Promise<SupportThreadSummary[]> {
  await ensureSupportTables();
  const result = await dbPool.query(
    `select ${summarySelect("admin", "userReadAt")} from "supportThread" t
     join "user" u on u.id = t."userId"
     ${LAST_MESSAGE_JOIN}
     where t."userId" = $1
     order by t."updatedAt" desc limit 50`,
    [userId],
  );
  return result.rows.map((row) => toSummary(row as Record<string, unknown>, false));
}

export async function listAdminThreads(): Promise<SupportThreadSummary[]> {
  await ensureSupportTables();
  const result = await dbPool.query(
    `select ${summarySelect("user", "adminReadAt")} from "supportThread" t
     join "user" u on u.id = t."userId"
     ${LAST_MESSAGE_JOIN}
     order by (t.status <> 'resolved') desc, t."updatedAt" desc limit 100`,
    [],
  );
  return result.rows.map((row) => toSummary(row as Record<string, unknown>, true));
}

async function loadThreadRow(threadId: string, client?: DbClient, forUpdate = false) {
  const sql =
    `select t.*, u.name as "userName", u.username as "userUsername",
            u."displayUsername" as "userDisplayUsername", u.email as "userEmail"
     from "supportThread" t join "user" u on u.id = t."userId"
     where t.id = $1` +
    " limit 1" +
    (forUpdate ? " for update of t" : "");
  const result = client ? await client.query(sql, [threadId]) : await dbPool.query(sql, [threadId]);
  return result.rows[0] as Record<string, unknown> | undefined;
}

async function loadMessages(threadId: string): Promise<SupportMessageView[]> {
  const result = await dbPool.query(
    `select m.id, m."senderRole", m.body, m."createdAt",
            u.name as "senderName", u.email as "senderEmail"
     from "supportMessage" m
     left join "user" u on u.id = m."senderUserId"
     where m."threadId" = $1
     order by m."createdAt" asc limit 200`,
    [threadId],
  );
  return result.rows.map((row) => {
    const r = row as Record<string, unknown>;
    const role = r.senderRole === "admin" ? "admin" : "user";
    return {
      id: String(r.id),
      senderRole: role as "user" | "admin",
      senderName:
        strOrNull(r.senderName) ??
        (role === "admin" ? "intCP support" : strOrNull(r.senderEmail) ?? "You"),
      body: String(r.body ?? ""),
      createdAt: iso(r.createdAt) ?? "",
    };
  });
}

function detailFromRow(
  row: Record<string, unknown>,
  messages: SupportMessageView[],
  withUser: boolean,
): SupportThreadDetail {
  const last = messages[messages.length - 1];
  const summary = toSummary(
    {
      ...row,
      lastMessageBody: last?.body ?? null,
      lastSenderRole: last?.senderRole ?? null,
      lastMessageAt: last ? new Date(last.createdAt) : null,
      unreadForViewer: 0,
    },
    withUser,
  );
  let sinceAdmin = 0;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].senderRole === "admin") break;
    sinceAdmin += 1;
  }
  return { ...summary, userMessagesSinceAdminReply: sinceAdmin, messages };
}

export async function getUserThread(
  userId: string,
  threadId: string,
  options?: { markRead?: boolean },
): Promise<SupportThreadDetail | null> {
  await ensureSupportTables();
  const row = await loadThreadRow(threadId);
  if (!row || String(row.userId) !== userId) return null;
  // GET reads stay pure: the read marker only moves when the caller
  // explicitly asks (the POST mark_read action after opening, and the
  // internal send/rate/notify returns below). Default true preserves
  // those internal callers.
  if (options?.markRead !== false) {
    await dbPool.query(
      'update "supportThread" set "userReadAt" = now() where id = $1 and "userId" = $2',
      [threadId, userId],
    );
  }
  const messages = await loadMessages(threadId);
  return detailFromRow(row, messages, false);
}

export async function getAdminThread(
  threadId: string,
  options?: { markRead?: boolean },
): Promise<SupportThreadDetail | null> {
  await ensureSupportTables();
  const row = await loadThreadRow(threadId);
  if (!row) return null;
  // Same rule as getUserThread: GET reads stay pure; only explicit
  // mark_read POSTs (and internal write returns) move the marker.
  if (options?.markRead !== false) {
    await dbPool.query(
      'update "supportThread" set "adminReadAt" = now() where id = $1',
      [threadId],
    );
  }
  const messages = await loadMessages(threadId);
  return detailFromRow(row, messages, true);
}

export interface UserIdentity {
  id: string;
  name: string;
  email: string;
  username: string | null;
  displayUsername: string | null;
}

async function notifyAdminOfUserMessage(
  user: UserIdentity,
  thread: { id: string; subject: string; failureContext: string | null },
  body: string,
): Promise<void> {
  const handle = user.displayUsername ?? user.username;
  const lines = [
    "New support message on intCP",
    "",
    "From: " + user.name + (handle ? " (@" + handle + ")" : "") + " <" + user.email + ">",
    "Subject: " + thread.subject,
  ];
  if (thread.failureContext) {
    lines.push("", "Playground failure context:", thread.failureContext);
  }
  lines.push("", "Message:", body, "", "Reply in the admin inbox: " + siteBaseUrl() + "/admin#inbox");
  try {
    await sendSupportNoticeMail({
      to: SUPPORT_NOTICE_EMAIL,
      subject: "intCP support: " + thread.subject,
      text: lines.join("\n"),
    });
  } catch {
    console.error("[intcp-inbox] admin notice failed unexpectedly");
  }
}

async function notifyUserOfAdminReply(
  userEmail: string | null,
  threadSubject: string,
  body: string,
): Promise<void> {
  if (!userEmail) return;
  const text = [
    "intCP support replied",
    "",
    "Subject: " + threadSubject,
    "",
    body,
    "",
    "See the reply in your inbox: " + siteBaseUrl() + "/yours#inbox",
    "",
    "Questions? Just write to help@intcp.online.",
  ].join("\n");
  try {
    await sendSupportNoticeMail({
      to: userEmail,
      subject: "intCP support replied: " + threadSubject,
      text,
    });
  } catch {
    console.error("[intcp-inbox] user reply notice failed unexpectedly");
  }
}

async function notifyUserThreadResolved(
  userEmail: string | null,
  threadSubject: string,
): Promise<void> {
  if (!userEmail) return;
  const text = [
    "Your intCP issue has been resolved",
    "",
    "Subject: " + threadSubject,
    "",
    "We have marked this issue as resolved. You can see the full conversation in your inbox:",
    siteBaseUrl() + "/yours#inbox",
    "",
    "Once resolved, you can also leave a star rating for this support in your inbox.",
    "",
    "Questions? Just write to help@intcp.online.",
  ].join("\n");
  try {
    await sendSupportNoticeMail({
      to: userEmail,
      subject: "intCP support: your issue has been resolved - " + threadSubject,
      text,
    });
  } catch {
    console.error("[intcp-inbox] resolved notice failed unexpectedly");
  }
}

export async function createUserThread(
  user: UserIdentity,
  input: { body: unknown; source?: unknown; failureContext?: unknown },
): Promise<SupportThreadDetail> {
  await ensureSupportTables();
  const body = cleanBody(input.body);
  const source = cleanSource(input.source);
  const failureContext = cleanContext(input.failureContext);
  const threadId = randomUUID();
  const subject = defaultSubject(body, source);

  const client = await dbPool.connect();
  try {
    await client.query("begin");
    await lockSupportSender(client, user.id);
    await enforceSendCap(client, user.id);
    await enforceOpenThreadCaps(client, user.id, source);
    await client.query(
      'insert into "supportThread" (id, "userId", subject, source, "failureContext") values ($1, $2, $3, $4, $5)',
      [threadId, user.id, subject, source, failureContext],
    );
    await client.query(
      'insert into "supportMessage" (id, "threadId", "senderUserId", "senderRole", body) values ($1, $2, $3, \'user\', $4)',
      [randomUUID(), threadId, user.id, body],
    );
    await client.query(
      'update "supportThread" set "updatedAt" = now(), "userReadAt" = now() where id = $1',
      [threadId],
    );
    await client.query("commit");
  } catch (error) {
    try {
      await client.query("rollback");
    } catch {
      // connection already broken; nothing to roll back
    }
    throw error;
  } finally {
    client.release();
  }

  // Saved first; the email notice is best-effort and never fails the send.
  await notifyAdminOfUserMessage(user, { id: threadId, subject, failureContext }, body);

  const detail = await getUserThread(user.id, threadId);
  if (!detail) throw new SupportError("Message could not be loaded after sending.", 500);
  return detail;
}

export async function postUserMessage(
  user: UserIdentity,
  threadId: string,
  rawBody: unknown,
): Promise<SupportThreadDetail | null> {
  await ensureSupportTables();
  const client = await dbPool.connect();
  let threadRow: Record<string, unknown> | undefined;
  let savedBody = "";
  try {
    await client.query("begin");
    await lockSupportSender(client, user.id);
    const row = await loadThreadRow(threadId, client, true);
    if (!row || String(row.userId) !== user.id) {
      await client.query("rollback");
      return null;
    }
    threadRow = row;
    // A resolved thread is closed for user messaging (rating stays
    // allowed via rateUserThread). Reject here, inside the row-locked
    // transaction, so a direct POST cannot slip a message through.
    if (String(row.status ?? "open") === "resolved") {
      throw new SupportError(
        "This issue is resolved, so it is closed for new messages. You can still rate this support.",
        409,
      );
    }
    const body = cleanBody(rawBody);
    await enforceSendCap(client, user.id);
    await enforceUserMessageLimit(client, threadId);
    await client.query(
      'insert into "supportMessage" (id, "threadId", "senderUserId", "senderRole", body) values ($1, $2, $3, \'user\', $4)',
      [randomUUID(), threadId, user.id, body],
    );
    await client.query(
      "update \"supportThread\" set \"updatedAt\" = now(), \"userReadAt\" = now() where id = $1",
      [threadId],
    );
    await client.query("commit");
    savedBody = body;
  } catch (error) {
    try {
      await client.query("rollback");
    } catch {
      // connection already broken; nothing to roll back
    }
    throw error;
  } finally {
    client.release();
  }
  await notifyAdminOfUserMessage(
    user,
    {
      id: threadId,
      subject: String(threadRow?.subject ?? "Support message"),
      failureContext: strOrNull(threadRow?.failureContext),
    },
    savedBody,
  );
  return getUserThread(user.id, threadId);
}

export async function postAdminReply(
  admin: UserIdentity,
  threadId: string,
  rawBody: unknown,
): Promise<SupportThreadDetail | null> {
  await ensureSupportTables();
  const client = await dbPool.connect();
  let threadRow: Record<string, unknown> | undefined;
  let savedBody = "";
  try {
    await client.query("begin");
    await lockSupportSender(client, admin.id);
    const row = await loadThreadRow(threadId, client, true);
    if (!row) {
      await client.query("rollback");
      return null;
    }
    threadRow = row;
    const body = cleanBody(rawBody, false);
    await enforceSendCap(client, admin.id);
    await client.query(
      'insert into "supportMessage" (id, "threadId", "senderUserId", "senderRole", body) values ($1, $2, $3, \'admin\', $4)',
      [randomUUID(), threadId, admin.id, body],
    );
    await client.query(
      'update "supportThread" set "updatedAt" = now(), "adminReadAt" = now() where id = $1',
      [threadId],
    );
    await client.query("commit");
    savedBody = body;
  } catch (error) {
    try {
      await client.query("rollback");
    } catch {
      // connection already broken; nothing to roll back
    }
    throw error;
  } finally {
    client.release();
  }
  // Bell gate: the reply-text copy email goes to the thread owner
  // only when the owner turned that issue's bell on. With the bell
  // off no copy is sent at all (the reply is still saved and visible
  // in the inbox, and the generic resolved mail still always goes
  // out when the thread is later resolved).
  if (notifyOrFalse(threadRow?.notifyOnReply)) {
    await notifyUserOfAdminReply(
      strOrNull(threadRow?.userEmail),
      String(threadRow?.subject ?? "Support message"),
      savedBody,
    );
  }
  return getAdminThread(threadId);
}

export async function setThreadStatus(
  threadId: string,
  status: "open" | "investigating" | "resolved",
): Promise<SupportThreadDetail | null> {
  await ensureSupportTables();
  const client = await dbPool.connect();
  let wasResolvedTransition = false;
  let userEmail: string | null = null;
  let threadSubject = "Support message";
  try {
    await client.query("begin");
    const row = await loadThreadRow(threadId, client, true);
    if (!row) {
      await client.query("rollback");
      return null;
    }
    const previous = String(row.status ?? "open");
    await client.query(
      'update "supportThread" set status = $2, "updatedAt" = now() where id = $1',
      [threadId, status],
    );
    await client.query("commit");
    wasResolvedTransition = status === "resolved" && previous !== "resolved";
    userEmail = strOrNull(row.userEmail);
    threadSubject = String(row.subject ?? "Support message");
  } catch (error) {
    try {
      await client.query("rollback");
    } catch {
      // connection already broken; nothing to roll back
    }
    throw error;
  } finally {
    client.release();
  }
  // Resolved mail is the generic notice with no reply text: it goes
  // out on the transition into resolved regardless of the bell.
  // Resolved mail goes out only on the transition into resolved, after
  // the save; a mail failure never undoes the resolve (best-effort mail).
  // The row lock above makes the transition check atomic, so two admin
  // clicks cannot both send it.
  if (wasResolvedTransition) {
    await notifyUserThreadResolved(userEmail, threadSubject);
  }
  return getAdminThread(threadId);
}

export async function rateUserThread(
  userId: string,
  threadId: string,
  rawRating: unknown,
): Promise<SupportThreadDetail | null> {
  await ensureSupportTables();
  const row = await loadThreadRow(threadId);
  if (!row || String(row.userId) !== userId) return null;
  if (String(row.status ?? "open") !== "resolved") {
    throw new SupportError("You can rate this support once it is resolved.", 400);
  }
  if (typeof rawRating !== "number" || !Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
    throw new SupportError("Please choose a rating from 1 to 5 stars.", 400);
  }
  // The first rating is final: once a rating exists it is locked, so
  // a later change attempt is rejected and the stored rating kept.
  if (ratingOrNull(row.rating) !== null) {
    throw new SupportError("This rating is locked and cannot be changed.", 409);
  }
  const updated = await dbPool.query(
    "update \"supportThread\" set rating = $3 where id = $1 and \"userId\" = $2 and status = 'resolved' and rating is null",
    [threadId, userId, rawRating],
  );
  if (!updated.rowCount) {
    // Lost a race with a concurrent first rating (or the thread
    // stopped being resolved): a locked rating stays locked.
    const latest = await loadThreadRow(threadId);
    if (latest && String(latest.userId) === userId && ratingOrNull(latest.rating) !== null) {
      throw new SupportError("This rating is locked and cannot be changed.", 409);
    }
    throw new SupportError("You can rate this support once it is resolved.", 400);
  }
  return getUserThread(userId, threadId);
}

export async function setThreadNotify(
  userId: string,
  threadId: string,
  rawEnabled: unknown,
): Promise<SupportThreadDetail | null> {
  await ensureSupportTables();
  if (typeof rawEnabled !== "boolean") {
    throw new SupportError("Please turn notifications on or off.");
  }
  const updated = await dbPool.query(
    'update "supportThread" set "notifyOnReply" = $3, "updatedAt" = now() where id = $1 and "userId" = $2',
    [threadId, userId, rawEnabled],
  );
  if (!updated.rowCount) return null;
  return getUserThread(userId, threadId);
}

export async function clearThreadHistory(
  threadId: string,
): Promise<SupportThreadDetail | null> {
  await ensureSupportTables();
  const client = await dbPool.connect();
  try {
    await client.query("begin");
    const row = await loadThreadRow(threadId, client, true);
    if (!row) {
      await client.query("rollback");
      return null;
    }
    if (String(row.status ?? "open") !== "resolved") {
      await client.query("rollback");
      throw new SupportError("Only a resolved thread can have its history cleared.", 409);
    }
    await client.query('delete from "supportMessage" where "threadId" = $1', [threadId]);
    await client.query(
      'update "supportThread" set "updatedAt" = now(), "userReadAt" = now(), "adminReadAt" = now() where id = $1',
      [threadId],
    );
    await client.query("commit");
  } catch (error) {
    try {
      await client.query("rollback");
    } catch {
      // connection already broken; nothing to roll back
    }
    throw error;
  } finally {
    client.release();
  }
  return getAdminThread(threadId);
}

export async function deleteResolvedThread(threadId: string): Promise<boolean | null> {
  await ensureSupportTables();
  const client = await dbPool.connect();
  try {
    await client.query("begin");
    const row = await loadThreadRow(threadId, client, true);
    if (!row) {
      await client.query("rollback");
      return null;
    }
    if (String(row.status ?? "open") !== "resolved") {
      await client.query("rollback");
      throw new SupportError("Only a resolved thread can be deleted.", 409);
    }
    await client.query('delete from "supportThread" where id = $1', [threadId]);
    await client.query("commit");
  } catch (error) {
    try {
      await client.query("rollback");
    } catch {
      // connection already broken; nothing to roll back
    }
    throw error;
  } finally {
    client.release();
  }
  return true;
}
