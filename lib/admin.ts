import { randomUUID } from "node:crypto";
import { auth } from "./auth";
import { dbPool } from "./db";
import { extractClientIp, hashIp } from "./client-ip";
import { sendNewsletterMail } from "./mail";

/**
 * Server-only /admin panel data + actions.
 *
 * Access model (fail closed): a signed-in user is an admin only when
 * their email appears in the server env INTCP_ADMIN_EMAILS
 * (comma-separated, checked case-insensitively). The env lives only in
 * /opt/intcp/.env on the VM; when it is unset the panel and every admin
 * API are locked for everyone. This module must never be imported from
 * client components; the page gate and every API route re-check here.
 *
 * IP visibility: only session.ipAddress (stored plain by Better Auth)
 * is ever shown, and only inside this gated panel. The mail/audit/flag
 * tables store salted ipHash values only; those are never presented as
 * IP addresses anywhere.
 *
 * Tables are created if missing (same belt-and-braces pattern as
 * lib/saved-problems.ts / lib/auth-guard.ts); the reviewed reference
 * DDL is db/admin-schema.sql.
 */

export type AdminIdentity = { id: string; email: string; name: string };

export class AdminActionError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

let ensurePromise: Promise<void> | null = null;

export function ensureAdminTables(): Promise<void> {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      await dbPool.query(
        'create table if not exists "adminBlockedUser" ("id" text not null primary key, "userId" text references "user"("id") on delete set null, "email" text not null, "username" text, "reason" text, "createdByEmail" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null)',
      );
      await dbPool.query(
        'create unique index if not exists "adminBlockedUser_email_key" on "adminBlockedUser" (lower("email"))',
      );
      await dbPool.query(
        'create unique index if not exists "adminBlockedUser_username_key" on "adminBlockedUser" (lower("username")) where "username" is not null',
      );
      await dbPool.query(
        'create table if not exists "adminAuditLog" ("id" text not null primary key, "adminUserId" text, "adminEmail" text not null, "action" text not null, "targetUserId" text, "targetEmail" text, "targetUsername" text, "detail" text, "ipHash" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null)',
      );
      await dbPool.query(
        'create table if not exists "newsletterCampaign" ("id" text not null primary key, "subject" text not null, "bodyText" text not null, "audience" text not null default \'verified\', "status" text not null default \'draft\', "createdByEmail" text not null, "recipientCount" integer not null default 0, "sentCount" integer not null default 0, "failedCount" integer not null default 0, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "sentAt" timestamptz)',
      );
      await dbPool.query(
        'create table if not exists "newsletterRecipient" ("id" text not null primary key, "campaignId" text not null references "newsletterCampaign"("id") on delete cascade, "userId" text references "user"("id") on delete set null, "email" text not null, "status" text not null default \'pending\', "errorCode" text, "sentAt" timestamptz, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, unique ("campaignId", "email"))',
      );
      await dbPool.query(
        'create table if not exists "cookieBannerSettings" ("id" text not null primary key, "enabled" boolean not null default false, "title" text not null, "message" text not null, "acceptLabel" text not null, "essentialLabel" text not null, "updatedByEmail" text, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null)',
      );
      await dbPool.query(
        "insert into \"cookieBannerSettings\" (id, enabled, title, message, \"acceptLabel\", \"essentialLabel\") values ('default', false, 'Cookies on intCP', 'We use essential cookies to keep you signed in. Optional cookies are off unless you allow them here. Your choice is saved on this device.', 'Accept all', 'Essential only') on conflict (id) do nothing",
      );
      await dbPool.query(
        'create table if not exists "announcementBannerSettings" ("id" text not null primary key, "enabled" boolean not null default true, "welcomeText" text not null, "announcements" text not null default \'[]\', "updatedByEmail" text, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null)',
      );
      await dbPool.query(
        "insert into \"announcementBannerSettings\" (id, enabled, \"welcomeText\", announcements) values ('default', true, $1, $2) on conflict (id) do nothing",
        [
          DEFAULT_ANNOUNCEMENT_WELCOME,
          JSON.stringify(DEFAULT_ANNOUNCEMENT_ITEMS),
        ],
      );
      // Tables the panel reads that other modules also auto-create; ensure
      // them here so a fresh deploy can render counts without ordering quirks.
      await dbPool.query(
        'create table if not exists "welcomeMailSend" ("id" text not null primary key, "userId" text not null references "user"("id") on delete cascade, "email" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, unique ("userId"))',
      );
      await dbPool.query(
        'create table if not exists "savedProblem" ("id" text not null primary key, "userId" text not null references "user"("id") on delete cascade, "problemSlug" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, unique ("userId", "problemSlug"))',
      );
      await dbPool.query(
        'create table if not exists "authFlag" ("id" text not null primary key, "email" text, "username" text, "ipHash" text not null, "score" integer not null, "reasons" text not null, "status" text not null default \'pending\', "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "reviewedAt" timestamptz)',
      );
      // Consecutive sign-in failure counter (lib/auth-guard.ts); ensured
      // here too so admin unblock/delete below can clear it safely.
      await dbPool.query(
        'create table if not exists "authLoginFailure" ("id" text not null primary key, "userId" text, email text not null, "failCount" integer not null default 0, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null)',
      );
      await dbPool.query(
        'create unique index if not exists "authLoginFailure_email_key" on "authLoginFailure" (lower(email))',
      );
    })().catch((error) => {
      ensurePromise = null;
      throw error;
    });
  }
  return ensurePromise;
}

/* ---------------- identity / gating ---------------- */

export function adminEmails(): string[] {
  const raw = process.env.INTCP_ADMIN_EMAILS ?? "";
  return [...new Set(raw.split(",").map((v) => v.trim().toLowerCase()).filter((v) => v.includes("@")))];
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return adminEmails().includes(email.trim().toLowerCase());
}

/**
 * True when a present Origin is not the canonical same-site origin.
 *
 * Fail-closed rule for browser requests (Origin present): the Origin
 * host must exactly equal the host of the canonical BETTER_AUTH_URL
 * from the server env (/opt/intcp/.env sets
 * BETTER_AUTH_URL=https://intcp.online in production). When
 * BETTER_AUTH_URL is missing or invalid (unparseable or non-http(s)),
 * every present-Origin sensitive request is rejected. X-Forwarded-Host,
 * Host and request.url are NEVER trusted to widen or replace the
 * canonical host: direct callers can spoof all three to match a forged
 * Origin, which is exactly the CSRF bypass this check exists to stop.
 * A forged Origin plus matching forwarded headers therefore still
 * mismatches whenever a canonical URL is configured, and cannot pass
 * at all when it is not.
 *
 * Requests with no Origin keep the previous behaviour and are not
 * rejected here: browsers always send Origin on POST fetch/form
 * submissions, so a missing Origin is a non-browser client whose
 * authentication and admin gating still apply in requireAdmin and the
 * callers (session cookie required, admin allowlist re-checked).
 * Opaque ("null") and unparseable origins are rejected.
 * Denial logs are reason-only: the origin host at most, never cookies,
 * bodies, credentials, tokens, emails or IPs.
 */
export function originMismatch(request: Request): boolean {
  const origin = request.headers.get("origin")?.trim();
  if (!origin) return false;
  if (origin === "null") {
    console.error("[origin-check] mismatch reason=opaque_origin");
    return true;
  }
  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    console.error("[origin-check] mismatch reason=unparseable_origin");
    return true;
  }
  if (!originHost) {
    console.error("[origin-check] mismatch reason=empty_origin_host");
    return true;
  }

  const canonicalRaw = process.env.BETTER_AUTH_URL?.trim();
  let canonicalHost: string | null = null;
  if (canonicalRaw) {
    try {
      const canonical = new URL(canonicalRaw);
      if (
        (canonical.protocol === "http:" || canonical.protocol === "https:") &&
        canonical.host
      ) {
        canonicalHost = canonical.host.toLowerCase();
      }
    } catch {
      canonicalHost = null;
    }
  }
  if (!canonicalHost) {
    console.error(
      `[origin-check] mismatch reason=canonical_missing_or_invalid originHost=${originHost}`,
    );
    return true;
  }

  const mismatch = originHost !== canonicalHost;
  if (mismatch) {
    console.error(`[origin-check] mismatch originHost=${originHost}`);
  }
  return mismatch;
}

type RequireResult =
  | { admin: AdminIdentity }
  | { admin: null; status: number; error: string };

export async function requireAdmin(request: Request): Promise<RequireResult> {
  let session: Awaited<ReturnType<typeof auth.api.getSession>> = null;
  try {
    session = await auth.api.getSession({ headers: request.headers });
  } catch {
    session = null;
  }
  const user = session?.user;
  if (!user?.id || !user?.email) {
    // Sanitized authz-denial log for monitoring (hashed IP only; never
    // emails, tokens or credentials). Repeated lines support future
    // threat detection on unauthorized admin API calls.
    console.error(
      `[admin-authz] denied status=401 reason=unauthenticated ipHash=${adminIpHash(extractClientIp(request))}`,
    );
    return { admin: null, status: 401, error: "unauthenticated" };
  }
  const email = user.email.trim().toLowerCase();
  if (!isAdminEmail(email)) {
    console.error(
      `[admin-authz] denied status=403 reason=forbidden ipHash=${adminIpHash(extractClientIp(request))}`,
    );
    return { admin: null, status: 403, error: "forbidden" };
  }
  return { admin: { id: user.id, email, name: user.name ?? email } };
}

export async function sessionAdmin(): Promise<AdminIdentity | null> {
  try {
    const { headers } = await import("next/headers");
    const session = await auth.api.getSession({ headers: await headers() });
    const user = session?.user;
    if (!user?.id || !user?.email) return null;
    const email = user.email.trim().toLowerCase();
    if (!isAdminEmail(email)) return null;
    return { id: user.id, email, name: user.name ?? email };
  } catch {
    return null;
  }
}

/* ---------------- row shapes ---------------- */

function iso(value: unknown): string | null {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
function num(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}
function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export interface AdminOverview {
  totalUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  blockedUsers: number;
  welcomeSent: number;
  savedProblems: number;
  pendingFlags: number;
  activeSessions: number;
  campaigns: number;
  newslettersSent: number;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  username: string | null;
  displayUsername: string | null;
  emailVerified: boolean;
  image: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  blocked: boolean;
  blockReason: string | null;
  lastIpAddress: string | null;
  lastUserAgent: string | null;
  lastSessionAt: string | null;
  sessionCount: number;
  savedCount: number;
  welcomeSentAt: string | null;
}

export interface WelcomeRow {
  email: string;
  createdAt: string | null;
  userId: string;
  username: string | null;
  displayUsername: string | null;
  name: string | null;
}

export interface FlagRow {
  id: string;
  email: string | null;
  username: string | null;
  score: number;
  reasons: string;
  createdAt: string | null;
}

export interface CampaignRow {
  id: string;
  subject: string;
  bodyText: string;
  audience: string;
  status: string;
  createdByEmail: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  createdAt: string | null;
  sentAt: string | null;
}

export interface CookieSettings {
  enabled: boolean;
  title: string;
  message: string;
  acceptLabel: string;
  essentialLabel: string;
  updatedAt: string | null;
}

export type AnnouncementHref = "/manim" | "/playground";

export interface AnnouncementItem {
  text: string;
  href: AnnouncementHref | null;
}

export interface AnnouncementSettings {
  enabled: boolean;
  welcomeText: string;
  announcements: AnnouncementItem[];
  updatedAt: string | null;
}

export const ANNOUNCEMENT_ITEM_MAX = 200;
export const ANNOUNCEMENT_MAX_ITEMS = 10;
export const DEFAULT_ANNOUNCEMENT_WELCOME =
  "Welcome to intCP — walkthroughs, live Manim animations and collections, built in the open.";

/**
 * Announcements shown by default, in loop order: Manim, Playground, then
 * a custom message (plain text, no link) that the admin can overwrite
 * at /admin. The custom slot is an ordinary announcement item: its text
 * and No link / Manim / Playground destination are editable there, and
 * the server allowlist still applies.
 */
export const DEFAULT_ANNOUNCEMENT_ITEMS: AnnouncementItem[] = [
  { text: "Watch every Manim animation in one place — open Manim", href: "/manim" },
  { text: "Run Java in the browser Playground — open Playground", href: "/playground" },
  { text: "New walkthroughs drop daily — pick a pattern, follow the dry run, try it yourself.", href: null },
];

/**
 * Plain-text only: collapse whitespace/control characters and cap the
 * length. Announcement text is rendered as React text everywhere and
 * never as HTML, so markup in a saved message stays inert text.
 */
export function cleanAnnouncementText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, ANNOUNCEMENT_ITEM_MAX);
}

/** Only the two safe internal feature destinations may ever be links. */
export function cleanAnnouncementHref(value: unknown): AnnouncementHref | null {
  return value === "/manim" || value === "/playground" ? value : null;
}

/**
 * One announcement item from stored/admin input. Accepts the legacy
 * plain-string shape (href inferred only for the two default feature
 * texts) and the current { text, href } shape; any other href (external
 * URLs included) is dropped to null so admin text can never create an
 * external or unsafe link.
 */
export function cleanAnnouncementItem(value: unknown): AnnouncementItem | null {
  if (typeof value === "string") {
    const text = cleanAnnouncementText(value);
    if (!text) return null;
    const href =
      text === DEFAULT_ANNOUNCEMENT_ITEMS[0].text
        ? ("/manim" as const)
        : text === DEFAULT_ANNOUNCEMENT_ITEMS[1].text
          ? ("/playground" as const)
          : null;
    return { text, href };
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const row = value as Record<string, unknown>;
    const text = cleanAnnouncementText(row.text);
    if (!text) return null;
    return { text, href: cleanAnnouncementHref(row.href) };
  }
  return null;
}

function parseAnnouncements(raw: unknown): AnnouncementItem[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items = parsed
      .map((v) => cleanAnnouncementItem(v))
      .filter((v): v is AnnouncementItem => v !== null)
      .slice(0, ANNOUNCEMENT_MAX_ITEMS);
    // Migration for the live test stubs left by rotation testing
    // ("done" / "done again"): signed-in users see the real Manim and
    // Playground feature announcements instead. Read-level only — the
    // next admin save at /admin persists whatever copy is shown there.
    if (
      items.length === 2 &&
      items[0].text.toLowerCase() === "done" &&
      items[1].text.toLowerCase() === "done again"
    ) {
      return DEFAULT_ANNOUNCEMENT_ITEMS.map((item) => ({ ...item }));
    }
    // One-time expansion of the previous default pair (Manim + Playground,
    // exact texts and hrefs) to the three-slot loop with the custom
    // message third. Read-level only, like the stub migration above: the
    // next admin save persists the expanded list, after which this branch
    // no longer matches, so repeated reads/saves can never stack up a
    // second copy of the custom message. Any admin-edited list (different
    // texts, hrefs, order, or a custom slot already present) is returned
    // exactly as stored.
    if (
      items.length === 2 &&
      items[0].text === DEFAULT_ANNOUNCEMENT_ITEMS[0].text &&
      items[0].href === DEFAULT_ANNOUNCEMENT_ITEMS[0].href &&
      items[1].text === DEFAULT_ANNOUNCEMENT_ITEMS[1].text &&
      items[1].href === DEFAULT_ANNOUNCEMENT_ITEMS[1].href
    ) {
      return DEFAULT_ANNOUNCEMENT_ITEMS.map((item) => ({ ...item }));
    }
    return items;
  } catch {
    return [];
  }
}

type AnyRow = Record<string, unknown>;

function mapUser(r: AnyRow): AdminUserRow {
  return {
    id: String(r.id),
    name: String(r.name ?? ""),
    email: String(r.email ?? ""),
    username: str(r.username),
    displayUsername: str(r.displayUsername),
    emailVerified: r.emailVerified === true,
    image: str(r.image),
    createdAt: iso(r.createdAt),
    updatedAt: iso(r.updatedAt),
    blocked: r.blocked === true,
    blockReason: str(r.blockReason),
    lastIpAddress: str(r.lastIpAddress),
    lastUserAgent: str(r.lastUserAgent),
    lastSessionAt: iso(r.lastSessionAt),
    sessionCount: num(r.sessionCount),
    savedCount: num(r.savedCount),
    welcomeSentAt: iso(r.welcomeSentAt),
  };
}

function mapCampaign(r: AnyRow): CampaignRow {
  return {
    id: String(r.id),
    subject: String(r.subject ?? ""),
    bodyText: String(r.bodyText ?? ""),
    audience: String(r.audience ?? "verified"),
    status: String(r.status ?? "draft"),
    createdByEmail: String(r.createdByEmail ?? ""),
    recipientCount: num(r.recipientCount),
    sentCount: num(r.sentCount),
    failedCount: num(r.failedCount),
    createdAt: iso(r.createdAt),
    sentAt: iso(r.sentAt),
  };
}

/* ---------------- reads ---------------- */

export async function getOverview(): Promise<AdminOverview> {
  await ensureAdminTables();
  const [users, welcome, saved, flags, sessions, campaigns] = await Promise.all([
    dbPool.query(
      'select count(*)::int as total, count(*) filter (where "emailVerified")::int as verified from "user"',
    ),
    dbPool.query('select count(*)::int as c from "welcomeMailSend"'),
    dbPool.query('select count(*)::int as c from "savedProblem"'),
    dbPool.query("select count(*)::int as c from \"authFlag\" where status = 'pending'"),
    dbPool.query('select count(*)::int as c from "session" where "expiresAt" > now()'),
    dbPool.query(
      "select count(*)::int as total, count(*) filter (where status = 'sent' or status = 'partial')::int as sent from \"newsletterCampaign\"",
    ),
  ]);
  const blocked = await dbPool.query('select count(*)::int as c from "adminBlockedUser"');
  const total = num((users.rows[0] as AnyRow)?.total);
  const verified = num((users.rows[0] as AnyRow)?.verified);
  const c = (r: { rows: AnyRow[] }) => num(r.rows[0]?.c);
  return {
    totalUsers: total,
    verifiedUsers: verified,
    unverifiedUsers: Math.max(0, total - verified),
    blockedUsers: c(blocked),
    welcomeSent: c(welcome),
    savedProblems: c(saved),
    pendingFlags: c(flags),
    activeSessions: c(sessions),
    campaigns: num((campaigns.rows[0] as AnyRow)?.total),
    newslettersSent: num((campaigns.rows[0] as AnyRow)?.sent),
  };
}

export async function listUsers(limit = 500): Promise<AdminUserRow[]> {
  await ensureAdminTables();
  const capped = Math.min(1000, Math.max(1, Math.floor(limit) || 500));
  const result = await dbPool.query(
    `select u.id, u.name, u.email, u."emailVerified", u.image, u."createdAt", u."updatedAt", u.username, u."displayUsername",
       b.reason as "blockReason", (b.id is not null) as blocked,
       ls."ipAddress" as "lastIpAddress", ls."userAgent" as "lastUserAgent", ls."createdAt" as "lastSessionAt",
       (select count(*)::int from "session" s where s."userId" = u.id) as "sessionCount",
       (select count(*)::int from "savedProblem" sp where sp."userId" = u.id) as "savedCount",
       w."createdAt" as "welcomeSentAt"
     from "user" u
     left join "adminBlockedUser" b on b."userId" = u.id
     left join lateral (
       select "ipAddress", "userAgent", "createdAt" from "session"
       where "userId" = u.id order by "createdAt" desc limit 1
     ) ls on true
     left join "welcomeMailSend" w on w."userId" = u.id
     order by u."createdAt" desc
     limit $1`,
    [capped],
  );
  return (result.rows as AnyRow[]).map(mapUser);
}

export async function listWelcomeHistory(limit = 500): Promise<WelcomeRow[]> {
  await ensureAdminTables();
  const capped = Math.min(1000, Math.max(1, Math.floor(limit) || 500));
  const result = await dbPool.query(
    `select w.email, w."createdAt", w."userId", u.username, u."displayUsername", u.name
     from "welcomeMailSend" w
     left join "user" u on u.id = w."userId"
     order by w."createdAt" desc
     limit $1`,
    [capped],
  );
  return (result.rows as AnyRow[]).map((r) => ({
    email: String(r.email ?? ""),
    createdAt: iso(r.createdAt),
    userId: String(r.userId ?? ""),
    username: str(r.username),
    displayUsername: str(r.displayUsername),
    name: str(r.name),
  }));
}

export async function listPendingFlags(limit = 100): Promise<FlagRow[]> {
  await ensureAdminTables();
  const result = await dbPool.query(
    `select id, email, username, score, reasons, "createdAt" from "authFlag"
     where status = 'pending' order by score desc, "createdAt" desc limit $1`,
    [Math.min(200, Math.max(1, limit))],
  );
  return (result.rows as AnyRow[]).map((r) => ({
    id: String(r.id),
    email: str(r.email),
    username: str(r.username),
    score: num(r.score),
    reasons: String(r.reasons ?? ""),
    createdAt: iso(r.createdAt),
  }));
}

export async function listCampaigns(limit = 50): Promise<CampaignRow[]> {
  await ensureAdminTables();
  const result = await dbPool.query(
    `select * from "newsletterCampaign" order by "createdAt" desc limit $1`,
    [Math.min(200, Math.max(1, limit))],
  );
  return (result.rows as AnyRow[]).map(mapCampaign);
}

export async function getCookieSettings(): Promise<CookieSettings> {
  await ensureAdminTables();
  const result = await dbPool.query('select * from "cookieBannerSettings" where id = $1', ["default"]);
  const r = (result.rows[0] ?? {}) as AnyRow;
  return {
    enabled: r.enabled === true,
    title: String(r.title ?? "Cookies on intCP"),
    message: String(r.message ?? ""),
    acceptLabel: String(r.acceptLabel ?? "Accept all"),
    essentialLabel: String(r.essentialLabel ?? "Essential only"),
    updatedAt: iso(r.updatedAt),
  };
}

/** Verified, non-admin, non-blocked recipients for the verified audience. */
export async function newsletterAudience(): Promise<Array<{ id: string; email: string; name: string }>> {
  await ensureAdminTables();
  const admins = adminEmails();
  const result = await dbPool.query(
    `select u.id, u.email, u.name from "user" u
     where u."emailVerified" = true
       and not exists (select 1 from "adminBlockedUser" b where b."userId" = u.id or lower(b.email) = lower(u.email))
     order by u."createdAt" asc`,
  );
  return (result.rows as AnyRow[])
    .map((r) => ({ id: String(r.id), email: String(r.email ?? "").trim().toLowerCase(), name: String(r.name ?? "") }))
    .filter((r) => r.email.includes("@") && !admins.includes(r.email));
}

/* ---------------- audit ---------------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function audit(client: any, admin: AdminIdentity, action: string, target: { id?: string | null; email?: string | null; username?: string | null }, ipHash: string, detail?: string) {
  await client.query(
    'insert into "adminAuditLog" (id, "adminUserId", "adminEmail", action, "targetUserId", "targetEmail", "targetUsername", detail, "ipHash") values ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    [randomUUID(), admin.id, admin.email, action, target.id ?? null, target.email ?? null, target.username ?? null, detail ?? null, ipHash],
  );
}

/**
 * Audit an admin action taken by a route outside this module's own
 * transactions (the support-inbox destructive actions). Same table and
 * shape as every other admin audit row; callers wrap it so an audit
 * failure never hides a completed action from the admin.
 */
export async function writeAdminAudit(
  admin: AdminIdentity,
  action: string,
  target: { id?: string | null; email?: string | null; username?: string | null },
  ipHash: string,
  detail?: string,
): Promise<void> {
  await ensureAdminTables();
  await audit(dbPool, admin, action, target, ipHash, detail);
}

/* ---------------- user actions ---------------- */

function assertNotProtected(admin: AdminIdentity, target: { id: string; email: string }) {
  if (target.id === admin.id || isAdminEmail(target.email)) {
    throw new AdminActionError("Admin accounts cannot be blocked or deleted from the panel.", 403);
  }
}

export async function blockUser(admin: AdminIdentity, targetUserId: string, reason: string | null, ipHash: string) {
  await ensureAdminTables();
  const client = await dbPool.connect();
  try {
    await client.query("begin");
    const found = await client.query('select id, email, username from "user" where id = $1 for update', [targetUserId]);
    const target = found.rows[0] as AnyRow | undefined;
    if (!target) throw new AdminActionError("User not found.", 404);
    const email = String(target.email).trim().toLowerCase();
    const username = str(target.username)?.toLowerCase() ?? null;
    assertNotProtected(admin, { id: String(target.id), email });
    await client.query(
      `insert into "adminBlockedUser" (id, "userId", email, username, reason, "createdByEmail")
       values ($1,$2,$3,$4,$5,$6)
       on conflict (lower(email)) do update set "userId" = excluded."userId", username = excluded.username, reason = excluded.reason`,
      [randomUUID(), String(target.id), email, username, reason && reason.slice(0, 500), admin.email],
    );
    await client.query('delete from "session" where "userId" = $1', [String(target.id)]);
    await audit(client, admin, "user_blocked", { id: String(target.id), email, username }, ipHash, reason ?? undefined);
    await client.query("commit");
    return { id: String(target.id), email };
  } catch (error) {
    try { await client.query("rollback"); } catch { /* already broken */ }
    throw error;
  } finally {
    client.release();
  }
}

export async function unblockUser(admin: AdminIdentity, targetUserId: string, ipHash: string) {
  await ensureAdminTables();
  const client = await dbPool.connect();
  try {
    await client.query("begin");
    const found = await client.query('select id, email, username from "user" where id = $1 for update', [targetUserId]);
    const target = found.rows[0] as AnyRow | undefined;
    if (!target) throw new AdminActionError("User not found.", 404);
    const email = String(target.email).trim().toLowerCase();
    const username = str(target.username)?.toLowerCase() ?? null;
    assertNotProtected(admin, { id: String(target.id), email });
    await client.query('delete from "adminBlockedUser" where "userId" = $1 or lower(email) = $2', [String(target.id), email]);
    // Unblocking (incl. auto-lock unlock) resets the failure counter, so
    // the next wrong attempt does not instantly re-lock the account.
    await client.query('delete from "authLoginFailure" where "userId" = $1 or lower(email) = $2', [String(target.id), email]);
    await audit(client, admin, "user_unblocked", { id: String(target.id), email, username }, ipHash);
    await client.query("commit");
    return { id: String(target.id), email };
  } catch (error) {
    try { await client.query("rollback"); } catch { /* already broken */ }
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteUser(admin: AdminIdentity, targetUserId: string, confirmEmail: string, ipHash: string) {
  await ensureAdminTables();
  const client = await dbPool.connect();
  try {
    await client.query("begin");
    const found = await client.query('select id, email, username from "user" where id = $1 for update', [targetUserId]);
    const target = found.rows[0] as AnyRow | undefined;
    if (!target) throw new AdminActionError("User not found.", 404);
    const email = String(target.email).trim().toLowerCase();
    const username = str(target.username)?.toLowerCase() ?? null;
    assertNotProtected(admin, { id: String(target.id), email });
    if ((confirmEmail ?? "").trim().toLowerCase() !== email) {
      throw new AdminActionError("Type the user email exactly to confirm deletion.", 400);
    }
    // Preserve the block on this email/username after deletion, and write the
    // audit row first so the record survives the cascade.
    await client.query(
      `insert into "adminBlockedUser" (id, "userId", email, username, reason, "createdByEmail")
       values ($1,$2,$3,$4,'Account deleted by admin',$5)
       on conflict (lower(email)) do update set "userId" = excluded."userId", username = coalesce(excluded.username, "adminBlockedUser".username)`,
      [randomUUID(), String(target.id), email, username, admin.email],
    );
    await audit(client, admin, "user_deleted", { id: String(target.id), email, username }, ipHash);
    await client.query('delete from "authLoginFailure" where "userId" = $1 or lower(email) = $2', [String(target.id), email]);
    await client.query('delete from "user" where id = $1', [String(target.id)]);
    await client.query("commit");
    return { id: String(target.id), email };
  } catch (error) {
    try { await client.query("rollback"); } catch { /* already broken */ }
    throw error;
  } finally {
    client.release();
  }
}

export async function reviewFlag(admin: AdminIdentity, flagId: string, ipHash: string) {
  await ensureAdminTables();
  const client = await dbPool.connect();
  try {
    await client.query("begin");
    const found = await client.query('select id, email, username, status from "authFlag" where id = $1 for update', [flagId]);
    const flag = found.rows[0] as AnyRow | undefined;
    if (!flag) throw new AdminActionError("Flag not found.", 404);
    if (String(flag.status) !== "pending") throw new AdminActionError("This flag is already reviewed.", 409);
    await client.query('update "authFlag" set status = \'reviewed\', "reviewedAt" = now() where id = $1', [flagId]);
    await audit(client, admin, "flag_reviewed", { email: str(flag.email), username: str(flag.username) }, ipHash, flagId);
    await client.query("commit");
    return { id: flagId };
  } catch (error) {
    try { await client.query("rollback"); } catch { /* already broken */ }
    throw error;
  } finally {
    client.release();
  }
}

/* ---------------- newsletter ---------------- */

export const NEWSLETTER_CAP = 200;

/**
 * Newsletter is deferred (Phase 2 R1): campaign creation and sending
 * stay disabled unless the server env explicitly opts in with
 * NEWSLETTER_ENABLED=true. Missing, empty, "false" or any other
 * invalid value fails closed, so a dropped/garbled env var can never
 * re-enable sending. Read-only history (listCampaigns) and the
 * newsletter tables are preserved untouched for a later phase.
 */
export function isNewsletterEnabled(): boolean {
  return process.env.NEWSLETTER_ENABLED?.trim().toLowerCase() === "true";
}

export function assertNewsletterEnabled(): void {
  if (!isNewsletterEnabled()) throw new AdminActionError("feature_disabled", 403);
}

export async function createCampaign(admin: AdminIdentity, subject: string, bodyText: string, ipHash: string) {
  assertNewsletterEnabled();
  await ensureAdminTables();
  const cleanSubject = subject.trim().slice(0, 200);
  const cleanBody = bodyText.trim().slice(0, 20000);
  if (cleanSubject.length < 3) throw new AdminActionError("Add a subject of at least 3 characters.", 400);
  if (cleanBody.length < 10) throw new AdminActionError("Add a message of at least 10 characters.", 400);
  const id = randomUUID();
  const client = await dbPool.connect();
  try {
    await client.query("begin");
    await client.query(
      'insert into "newsletterCampaign" (id, subject, "bodyText", audience, status, "createdByEmail") values ($1,$2,$3,\'verified\',\'draft\',$4)',
      [id, cleanSubject, cleanBody, admin.email],
    );
    await audit(client, admin, "newsletter_created", {}, ipHash, id);
    await client.query("commit");
  } catch (error) {
    try { await client.query("rollback"); } catch { /* already broken */ }
    throw error;
  } finally {
    client.release();
  }
  const found = await dbPool.query('select * from "newsletterCampaign" where id = $1', [id]);
  return mapCampaign(found.rows[0] as AnyRow);
}

export async function sendCampaign(admin: AdminIdentity, campaignId: string, ipHash: string) {
  assertNewsletterEnabled();
  await ensureAdminTables();
  const found = await dbPool.query('select * from "newsletterCampaign" where id = $1', [campaignId]);
  const campaign = found.rows[0] as AnyRow | undefined;
  if (!campaign) throw new AdminActionError("Campaign not found.", 404);
  if (String(campaign.status) !== "draft") {
    throw new AdminActionError("Only a draft campaign can be sent. Sent campaigns cannot be resent.", 409);
  }
  const audience = await newsletterAudience();
  if (audience.length === 0) throw new AdminActionError("No verified non-admin recipients right now.", 400);
  if (audience.length > NEWSLETTER_CAP) {
    throw new AdminActionError(`Audience is ${audience.length} people, over the ${NEWSLETTER_CAP} per-send cap. Nothing was sent.`, 400);
  }

  const client = await dbPool.connect();
  try {
    await client.query("begin");
    const locked = await client.query('select status from "newsletterCampaign" where id = $1 for update', [campaignId]);
    if (String((locked.rows[0] as AnyRow)?.status) !== "draft") {
      throw new AdminActionError("Only a draft campaign can be sent.", 409);
    }
    await client.query(
      'update "newsletterCampaign" set status = \'sending\', "recipientCount" = $2 where id = $1',
      [campaignId, audience.length],
    );
    for (const person of audience) {
      await client.query(
        'insert into "newsletterRecipient" (id, "campaignId", "userId", email, status) values ($1,$2,$3,$4,\'pending\') on conflict ("campaignId", email) do nothing',
        [randomUUID(), campaignId, person.id, person.email],
      );
    }
    await audit(client, admin, "newsletter_send_started", {}, ipHash, `${campaignId}:${audience.length}`);
    await client.query("commit");
  } catch (error) {
    try { await client.query("rollback"); } catch { /* already broken */ }
    throw error;
  } finally {
    client.release();
  }

  const subject = String(campaign.subject ?? "");
  const body = String(campaign.bodyText ?? "");
  const footer =
    "\n\n— intCP\nYou are receiving this because you have a verified intCP account. To unsubscribe, reply with \"Unsubscribe\" or write to help@intcp.online.";
  let sent = 0;
  let failed = 0;
  for (const person of audience) {
    const ok = await sendNewsletterMail({ to: person.email, subject, text: body + footer });
    if (ok) {
      sent += 1;
      await dbPool.query('update "newsletterRecipient" set status = \'sent\', "sentAt" = now() where "campaignId" = $1 and email = $2', [campaignId, person.email]);
    } else {
      failed += 1;
      await dbPool.query('update "newsletterRecipient" set status = \'failed\', "errorCode" = \'transport\' where "campaignId" = $1 and email = $2', [campaignId, person.email]);
    }
  }
  const status = failed === 0 ? "sent" : sent === 0 ? "failed" : "partial";
  await dbPool.query(
    'update "newsletterCampaign" set status = $2, "sentCount" = $3, "failedCount" = $4, "sentAt" = now() where id = $1',
    [campaignId, status, sent, failed],
  );
  const auditClient = await dbPool.connect();
  try {
    await audit(auditClient, admin, "newsletter_sent", {}, ipHash, `${campaignId}:${status}:${sent}/${failed}`);
  } finally {
    auditClient.release();
  }
  const updated = await dbPool.query('select * from "newsletterCampaign" where id = $1', [campaignId]);
  return mapCampaign(updated.rows[0] as AnyRow);
}

/* ---------------- cookie settings ---------------- */

export async function saveCookieSettings(admin: AdminIdentity, input: Partial<CookieSettings>, ipHash: string) {
  await ensureAdminTables();
  const clean = {
    enabled: input.enabled === true,
    title: (input.title ?? "").trim().slice(0, 120) || "Cookies on intCP",
    message: (input.message ?? "").trim().slice(0, 1000) || "We use essential cookies to keep you signed in.",
    acceptLabel: (input.acceptLabel ?? "").trim().slice(0, 60) || "Accept all",
    essentialLabel: (input.essentialLabel ?? "").trim().slice(0, 60) || "Essential only",
  };
  const client = await dbPool.connect();
  try {
    await client.query("begin");
    await client.query(
      `update "cookieBannerSettings" set enabled = $1, title = $2, message = $3, "acceptLabel" = $4, "essentialLabel" = $5, "updatedByEmail" = $6, "updatedAt" = now() where id = 'default'`,
      [clean.enabled, clean.title, clean.message, clean.acceptLabel, clean.essentialLabel, admin.email],
    );
    await audit(client, admin, "cookie_settings_saved", {}, ipHash, clean.enabled ? "enabled" : "disabled");
    await client.query("commit");
  } catch (error) {
    try { await client.query("rollback"); } catch { /* already broken */ }
    throw error;
  } finally {
    client.release();
  }
  return getCookieSettings();
}

export async function getAnnouncementSettings(): Promise<AnnouncementSettings> {
  await ensureAdminTables();
  const result = await dbPool.query('select * from "announcementBannerSettings" where id = $1', ["default"]);
  const r = (result.rows[0] ?? {}) as AnyRow;
  return {
    enabled: r.enabled === true,
    welcomeText: cleanAnnouncementText(r.welcomeText) || DEFAULT_ANNOUNCEMENT_WELCOME,
    announcements: parseAnnouncements(r.announcements),
    updatedAt: iso(r.updatedAt),
  };
}

export async function saveAnnouncementSettings(admin: AdminIdentity, input: Partial<AnnouncementSettings>, ipHash: string) {
  await ensureAdminTables();
  const announcements = (Array.isArray(input.announcements) ? input.announcements : [])
    .map((v) => cleanAnnouncementItem(v))
    .filter((v): v is AnnouncementItem => v !== null)
    .slice(0, ANNOUNCEMENT_MAX_ITEMS);
  const clean = {
    enabled: input.enabled === true,
    welcomeText: cleanAnnouncementText(input.welcomeText) || DEFAULT_ANNOUNCEMENT_WELCOME,
    announcements: JSON.stringify(announcements),
  };
  const client = await dbPool.connect();
  try {
    await client.query("begin");
    await client.query(
      `insert into "announcementBannerSettings" (id, enabled, "welcomeText", announcements, "updatedByEmail", "updatedAt") values ('default', $1, $2, $3, $4, now()) on conflict (id) do update set enabled = excluded.enabled, "welcomeText" = excluded."welcomeText", announcements = excluded.announcements, "updatedByEmail" = excluded."updatedByEmail", "updatedAt" = now()`,
      [clean.enabled, clean.welcomeText, clean.announcements, admin.email],
    );
    await audit(client, admin, "announcement_settings_saved", {}, ipHash, `${clean.enabled ? "enabled" : "disabled"}:${announcements.length}`);
    await client.query("commit");
  } catch (error) {
    try { await client.query("rollback"); } catch { /* already broken */ }
    throw error;
  } finally {
    client.release();
  }
  return getAnnouncementSettings();
}

export function adminIpHash(ip: string | null): string {
  return hashIp(ip);
}
