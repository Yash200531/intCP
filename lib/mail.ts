import { randomUUID } from "node:crypto";
import { appendFile } from "node:fs/promises";
import nodemailer from "nodemailer";
import { dbPool } from "./db";
import {
  extractClientIp,
  hashRateLimitIp,
  legacyExtractClientIp,
  legacyHashIp,
} from "./client-ip";

/**
 * Server-only auth mail (Phase 4 of the login/signup roadmap).
 *
 * Delivery is iCloud custom-domain SMTP on smtp.mail.me.com:587 with
 * STARTTLS, authenticated as the Apple ID account (SMTP_USER is that
 * Apple ID email, not the custom-domain From address). Credentials come
 * only from the server environment (/opt/intcp/.env on the VM): SMTP_USER
 * (the Apple ID email) and SMTP_PASS (an iCloud app-specific password
 * for that Apple ID, never the Apple ID password). SMTP_FROM is the
 * visible sender (no-reply@intcp.online on the live VM).
 * Replies go to the human inbox help@intcp.online.
 *
 * Anti mail-bombing guard (durable, in Postgres table authMailSend - see
 * db/mail-schema.sql), applied before every verification/reset send:
 * - at most 3 mails per email address per purpose per rolling 24 hours
 * - progressive per-email cooldown: 60s after the 1st mail in the last
 *   hour, doubling per repeat (60 * 2^(n-1) seconds, capped at 900s)
 * - at most 5 mails per hour per IP (all recipients/purposes combined);
 *   IPs are only ever stored as a salted SHA-256 hash
 * A suppressed request sends nothing, throws nothing, and never invalidates
 * mail that was already sent - callers (Better Auth hooks) keep returning
 * their generic success responses, so addresses are never enumerable.
 * The slot is reserved (row inserted) before sending, keeping its own
 * reservation id for this attempt only. Outcomes after that:
 * - confirmed SMTP acceptance (sendMail resolves): the reservation is
 *   kept and counts normally (cooldown + daily/IP caps).
 * - DEFINITE failure (the message was never accepted: no transporter,
 *   auth/envelope/recipient rejection, an explicit SMTP rejection
 *   reply, or a failure before the DATA stage): only THIS attempt's
 *   reservation row (by its id) is released - mirroring the welcome
 *   mail below - so the failure does not burn cooldown/cap budget and
 *   a resend can retry immediately. A newer concurrent reservation
 *   for the same email/IP is a different row and is never touched.
 * - AMBIGUOUS outcome (timeout/disconnect during or after DATA, or an
 *   error with no stage evidence - the server may have accepted the
 *   message): the reservation is KEPT (counts like a sent mail) and
 *   the outcome is logged distinctly as ambiguous for follow-up. It
 *   is never blindly released, so we cannot double-send into a
 *   possibly-accepted message. Registration still succeeds either
 *   way: none of these paths throws into the auth flow.
 * If the guard table/DB is unavailable the guard fails closed and
 * suppresses the send (nothing was reserved, so nothing to release);
 * a cap/cooldown suppression likewise reserves nothing. Suppressions
 * are logged server-side with reason + purpose only (daily-cap /
 * cooldown / ip-cap) so journalctl can diagnose a missing mail
 * without enumerating anybody; user-facing responses are unchanged."
 *
 * Local testing only: when AUTH_MAIL_CAPTURE_FILE is set and the server
 * is not production - or is a production-mode build pointed at a loopback
 * BETTER_AUTH_URL (local end-to-end tests) - mail goes to a nodemailer
 * JSON transport and each message is appended to that file so tests can
 * read the links. The deployed VM (https://intcp.online, NODE_ENV from
 * systemd) can never use capture; that env var must never be set there.
 */

export type MailPurpose = "verification" | "reset";

type MailUser = {
  id?: string;
  email: string;
  name?: string;
};

type MailHookData = {
  user: MailUser;
  url: string;
  token: string;
};

const DEFAULT_FROM = "no-reply@intcp.online";
const REPLY_TO = "help@intcp.online";
const DAILY_MAX_PER_EMAIL = 3;
const HOURLY_MAX_PER_IP = 5;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(value: string): string {
  return value
    .replaceAll("\u0026", "\u0026amp;")
    .replaceAll("\u003c", "\u0026lt;")
    .replaceAll("\u003e", "\u0026gt;")
    .replaceAll("\u0022", "\u0026quot;")
    .replaceAll("\u0027", "\u0026#39;");
}

function isValidEmail(value: string): boolean {
  if (value.length > 254) return false;
  return EMAIL_PATTERN.test(value);
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

// Subjects can carry user-derived text (support thread subjects are the
// first line of a user message; newsletter subjects are admin text).
// Collapse any CR/LF so a crafted value can never inject extra mail
// headers, whatever the transport's own header handling does.
function sanitizeMailSubject(value: string): string {
  return value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Reserve one mail slot inside a transaction (per-email then per-IP
 * advisory locks, always in that order). Returns the new row id only
 * when the send may proceed, or null when suppressed/failed closed.
 * The caller releases this id on definite transport failure (see
 * releaseMailSlot) and keeps it on a successful hand-off.
 */
async function reserveMailSlot(
  email: string,
  purpose: MailPurpose,
  ipHash: string,
  // Dual-read transition: pre-R2 authMailSend rows stored the legacy
  // single-domain hash. The per-IP cap counts either hash; the
  // advisory lock key and every new write stay on the new rate hash.
  legacyIpHash?: string,
) {
  const client = await dbPool.connect();
  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(hashtext($1))", [
      "intcp-mail-email:" + email,
    ]);
    await client.query("select pg_advisory_xact_lock(hashtext($1))", [
      "intcp-mail-ip:" + ipHash,
    ]);

    const daily = await client.query(
      "select count(*)::int as count from \"authMailSend\" where email = $1 and purpose = $2 and \"createdAt\" > now() - interval '24 hours'",
      [email, purpose],
    );
    const dailyCount = Number(daily.rows[0]?.count ?? 0);
    if (!(dailyCount >= DAILY_MAX_PER_EMAIL)) {
      // daily cap not reached - fall through to cooldown/IP checks below
    } else {
      await client.query("commit");
      console.error("[intcp-mail] suppressed " + purpose + " mail (daily-cap)");
      return null;
    }

    const recent = await client.query(
      "select count(*)::int as count, max(\"createdAt\") as last_at from \"authMailSend\" where email = $1 and purpose = $2 and \"createdAt\" > now() - interval '1 hour'",
      [email, purpose],
    );
    const recentCount = Number(recent.rows[0]?.count ?? 0);
    const lastAtRaw = recent.rows[0]?.last_at;
    if (recentCount > 0 && lastAtRaw) {
      const cooldownSeconds = Math.min(900, 60 * 2 ** (recentCount - 1));
      const lastAt = new Date(lastAtRaw).getTime();
      if (lastAt + cooldownSeconds * 1000 > Date.now()) {
        await client.query("commit");
        console.error("[intcp-mail] suppressed " + purpose + " mail (cooldown)");
        return null;
      }
    }

    const ipRecent = await client.query(
      "select count(*)::int as count from \"authMailSend\" where \"ipHash\" = ANY($1::text[]) and \"createdAt\" > now() - interval '1 hour'",
      [[ipHash, legacyIpHash ?? ipHash]],
    );
    const ipCount = Number(ipRecent.rows[0]?.count ?? 0);
    if (ipCount >= HOURLY_MAX_PER_IP) {
      await client.query("commit");
      console.error("[intcp-mail] suppressed " + purpose + " mail (ip-cap)");
      return null;
    }

    const reservationId = randomUUID();
    await client.query(
      "insert into \"authMailSend\" (id, email, purpose, \"ipHash\") values ($1, $2, $3, $4)",
      [reservationId, email, purpose, ipHash],
    );
    await client.query("commit");
    return reservationId;
  } catch {
    try {
      await client.query("rollback");
    } catch {
      // connection already broken; nothing to roll back
    }
    console.error("[intcp-mail] guard unavailable; suppressing " + purpose + " mail");
    return null;
  } finally {
    client.release();
  }
}

/**
 * Release one reserved slot after a definite transport failure, so the
 * failed attempt does not consume cooldown/daily/IP cap budget (the
 * welcome-mail path below does the same with its reservation). Best
 * effort only: a release failure is logged and the slot simply counts
 * as before - the send already failed either way, and mail callers
 * must never throw into the auth flow.
 */
async function releaseMailSlot(reservationId: string, purpose: MailPurpose) {
  try {
    await dbPool.query(
      'delete from "authMailSend" where id = $1 and purpose = $2',
      [reservationId, purpose],
    );
  } catch {
    console.error(
      "[intcp-mail] could not release " + purpose + " mail reservation (reservation=" + reservationId + ")",
    );
  }
}

function captureFilePath(): string | null {
  const value = process.env.AUTH_MAIL_CAPTURE_FILE?.trim();
  if (!value) return null;
  if (process.env.NODE_ENV !== "production") return value;
  // Production-mode servers on a loopback base URL are local tests only
  // (the deployed VM uses https://intcp.online and can never capture).
  try {
    const host = new URL(
      process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000",
    ).hostname;
    if (["localhost", "127.0.0.1", "::1"].includes(host)) return value;
  } catch {
    return null;
  }
  return null;
}

function fromAddress(): string {
  const configured = process.env.SMTP_FROM?.trim().toLowerCase();
  return configured && isValidEmail(configured) ? configured : DEFAULT_FROM;
}

/**
 * Returns a transporter, or null when no usable credentials are configured
 * (SMTP mode). Capture mode (local tests only) never needs credentials.
 */
function createTransporter() {
  if (captureFilePath()) {
    return nodemailer.createTransport({ jsonTransport: true });
  }
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return null;
  const portRaw = Number.parseInt(process.env.SMTP_PORT ?? "587", 10);
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 587;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST?.trim() || "smtp.mail.me.com",
    port,
    secure: port === 465,
    // On 587 STARTTLS must be mandatory, not opportunistic: credentials
    // are only sent after the upgrade succeeds. (465 is implicit TLS.)
    requireTLS: port !== 465,
    auth: { user, pass },
  });
}

function buildHtml(parts: {
  heading: string;
  intro: string;
  linkLabel: string;
  link: string;
  footnote: string;
}): string {
  const safeLink = escapeHtml(parts.link);
  return (
    "\u003cp\u003e" + escapeHtml(parts.heading) + "\u003c/p\u003e" +
    "\u003cp\u003e" + escapeHtml(parts.intro) + "\u003c/p\u003e" +
    "\u003cp\u003e\u003ca href=\"" + safeLink + "\"\u003e" + escapeHtml(parts.linkLabel) + "\u003c/a\u003e\u003c/p\u003e" +
    "\u003cp\u003e" + escapeHtml(parts.footnote) + "\u003c/p\u003e"
  );
}

type OutgoingMail = {
  to: string;
  purpose: MailPurpose;
  subject: string;
  text: string;
  html: string;
  request?: Request;
  from?: string;
  bcc?: string;
};

type SmtpFailureKind = "definite" | "ambiguous";

/**
 * Classify a sendMail throw as a DEFINITE failure (SMTP never accepted
 * the message, so releasing this attempt's reservation cannot cause a
 * duplicate) or AMBIGUOUS (timeout/disconnect around DATA, QUIT after
 * acceptance, or no stage evidence - the message may have been
 * accepted, so the reservation must be kept). Only the error's code /
 * numeric SMTP response code / current command stage are read - never
 * the message text, addresses, or any secret - and codes are only
 * logged if they match a safe character set.
 */
function classifySmtpFailure(error: unknown): {
  kind: SmtpFailureKind;
  code: string;
  responseCode: number | null;
} {
  const e = error as { code?: unknown; responseCode?: unknown; command?: unknown } | null;
  const code =
    typeof e?.code === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(e.code) ? e.code : "";
  const responseCode =
    typeof e?.responseCode === "number" && Number.isFinite(e.responseCode)
      ? e.responseCode
      : null;
  const command = typeof e?.command === "string" ? e.command.toUpperCase() : "";

  // An explicit SMTP reply (4xx/5xx): the server answered and did not
  // accept this message - definite, whatever stage it was.
  if (responseCode !== null) return { kind: "definite", code, responseCode };
  // Failure while sending DATA (or disconnects with no earlier stage):
  // acceptance is uncertain - ambiguous, keep the reservation.
  if (command.includes("DATA")) return { kind: "ambiguous", code, responseCode };
  // Auth / envelope / connection establishment failures happen before
  // any message could be accepted - definite.
  if (code === "EAUTH" || code === "EENVELOPE" || code === "ECONNREFUSED" || code === "ECONNECTION") {
    return { kind: "definite", code, responseCode };
  }
  // Failed at a named pre-DATA stage (connect/auth/MAIL FROM/RCPT TO):
  // DATA was never sent, so nothing could be accepted - definite.
  // QUIT is excluded: it only runs after acceptance, so a QUIT failure
  // falls through to ambiguous below.
  if (command && command !== "QUIT") return { kind: "definite", code, responseCode };
  // Timeouts, socket drops, QUIT failures, and shapeless errors: we
  // cannot prove non-acceptance, so treat as ambiguous and keep.
  return { kind: "ambiguous", code, responseCode };
}

/**
 * Guard, then send. Never throws: Better Auth hooks must keep their
 * generic responses even when mail transport is down or unconfigured.
 * Returns true only when a mail was actually handed to the transport.
 */
async function sendGuardedMail(mail: OutgoingMail) {
  const email = normalizeEmail(mail.to);
  if (!isValidEmail(email)) {
    console.error("[intcp-mail] invalid recipient for " + mail.purpose + " mail");
    return false;
  }
  const ipHash = hashRateLimitIp(extractClientIp(mail.request));
  const legacyIpHash = legacyHashIp(legacyExtractClientIp(mail.request));
  const reservationId = await reserveMailSlot(email, mail.purpose, ipHash, legacyIpHash);
  if (!reservationId) return false;

  const transporter = createTransporter();
  if (!transporter) {
    // Definite failure: no transport exists, so no SMTP acceptance was
    // possible. Release only this attempt's reservation (by its id).
    console.error(
      "[intcp-mail] " + mail.purpose + " mail not sent (transport not configured) reservation=" + reservationId + "; releasing reservation (definite failure)",
    );
    await releaseMailSlot(reservationId, mail.purpose);
    return false;
  }
  const cleanSubject = sanitizeMailSubject(mail.subject);
  try {
    await transporter.sendMail({
      from: mail.from ?? "intCP \u003c" + fromAddress() + "\u003e",
      to: email,
      ...(mail.bcc ? { bcc: mail.bcc } : {}),
      replyTo: REPLY_TO,
      subject: cleanSubject,
      text: mail.text,
      html: mail.html,
    });
  } catch (error) {
    const failure = classifySmtpFailure(error);
    const detail =
      "(" +
      (failure.code || "unknown") +
      (failure.responseCode !== null ? " SMTP " + failure.responseCode : "") +
      ")";
    if (failure.kind === "definite") {
      // SMTP never accepted the message: release ONLY this attempt's
      // reservation (by id) so it does not burn cooldown/cap budget
      // (mirrors welcome mail). Newer reservations are other rows.
      console.error(
        "[intcp-mail] " + mail.purpose + " mail failed definite " + detail + " reservation=" + reservationId + "; releasing reservation",
      );
      await releaseMailSlot(reservationId, mail.purpose);
    } else {
      // Ambiguous: the server may have accepted the message. Keep this
      // attempt's reservation (it counts like a send) and log it
      // distinctly instead of blindly releasing / risking a duplicate.
      console.error(
        "[intcp-mail] " + mail.purpose + " mail outcome ambiguous " + detail + " reservation=" + reservationId + "; keeping reservation",
      );
    }
    return false;
  }

  const capture = captureFilePath();
  if (capture) {
    try {
      await appendFile(
        capture,
        JSON.stringify({ to: email, subject: cleanSubject, text: mail.text, html: mail.html, from: mail.from ?? "intCP \u003c" + fromAddress() + "\u003e", bcc: mail.bcc ?? null, replyTo: REPLY_TO }) + "\n",
        "utf8",
      );
    } catch {
      console.error("[intcp-mail] capture write failed for " + mail.purpose + " mail");
    }
  }
  return true;
}

/**
 * Better Auth builds the verification URL for the frontend /verify-email
 * page. intCP's email link instead points straight at the API endpoint so
 * one click verifies and signs in (autoSignInAfterVerification) and then
 * honours callbackURL. The /verify-email page also handles ?token= links
 * as a fallback.
 */
function directVerificationLink(url: string): string {
  try {
    const parsed = new URL(url);
    // Better Auth baseURL already ends in /api/auth on this site, so the
    // built URL usually points at the API endpoint already - leave those
    // untouched instead of doubling the prefix.
    if (parsed.pathname.endsWith("/api/auth/verify-email")) {
      return parsed.toString();
    }
    if (parsed.pathname.endsWith("/verify-email")) {
      parsed.pathname = parsed.pathname.slice(0, parsed.pathname.length - "/verify-email".length) + "/api/auth/verify-email";
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

export async function sendVerificationMail(data: MailHookData, request?: Request) {
  try {
    const link = directVerificationLink(data.url);
    await sendGuardedMail({
      to: data.user.email,
      purpose: "verification",
      subject: "Verify your intCP email",
      text:
        "Verify your intCP email\n\n" +
        "Open the link below to confirm your email address and finish setting up your intCP account. The link is valid for 24 hours.\n\n" +
        link +
        "\n\nIf you did not create an intCP account, ignore this email - nothing will happen without the click.",
      html: buildHtml({
        heading: "Verify your intCP email",
        intro: "Open the link below to confirm your email address and finish setting up your intCP account. The link is valid for 24 hours.",
        linkLabel: "Verify my email",
        link,
        footnote: "If you did not create an intCP account, ignore this email - nothing will happen without the click.",
      }),
      request,
    });
  } catch {
    console.error("[intcp-mail] verification mail failed unexpectedly");
  }
}

export async function sendResetPasswordMail(data: MailHookData, request?: Request) {
  try {
    const sent = await sendGuardedMail({
      to: data.user.email,
      purpose: "reset",
      subject: "Reset your intCP password",
      text:
        "Reset your intCP password\n\n" +
        "Open the link below to choose a new password. The link is valid for 1 hour and can only be used once. Requesting a newer reset link makes older ones stop working.\n\n" +
        data.url +
        "\n\nIf you did not request this, ignore this email - your password stays unchanged.",
      html: buildHtml({
        heading: "Reset your intCP password",
        intro: "Open the link below to choose a new password. The link is valid for 1 hour and can only be used once. Requesting a newer reset link makes older ones stop working.",
        linkLabel: "Reset my password",
        link: data.url,
        footnote: "If you did not request this, ignore this email - your password stays unchanged.",
      }),
      request,
    });
    // One active reset link per user: once a new mail is actually sent,
    // earlier emailed reset tokens stop working. Suppressed/failed sends
    // never reach this, so already-sent mail stays valid.
    if (sent && data.user.id) {
      try {
        await dbPool.query(
          "delete from \"verification\" where value = $1 and identifier like 'reset-password:%' and identifier " + "\u003c" + "> $2",
          [data.user.id, "reset-password:" + data.token],
        );
      } catch {
        console.error("[intcp-mail] could not retire older reset tokens");
      }
    }
  } catch {
    console.error("[intcp-mail] reset mail failed unexpectedly");
  }
}

/**
 * Admin newsletter send (lib/admin.ts). Admin-initiated, so it does not
 * use the per-email anti mail-bombing slots above; the panel caps each
 * send, records every recipient, and audits the campaign instead.
 * Same iCloud SMTP identity and local-test capture transport as the
 * auth mail. Returns true only on a successful transport hand-off.
 */
export async function sendNewsletterMail(mail: {
  to: string;
  subject: string;
  text: string;
}): Promise<boolean> {
  const email = normalizeEmail(mail.to);
  if (!isValidEmail(email)) return false;
  const transporter = createTransporter();
  if (!transporter) {
    console.error("[intcp-mail] newsletter mail not sent (transport not configured)");
    return false;
  }
  const from = "intCP <" + fromAddress() + ">";
  try {
    await transporter.sendMail({
      from,
      to: email,
      replyTo: REPLY_TO,
      subject: sanitizeMailSubject(mail.subject).slice(0, 200),
      text: mail.text,
      headers: {
        "List-Unsubscribe": "<mailto:help@intcp.online?subject=Unsubscribe%20intCP%20newsletter>",
      },
    });
  } catch (error) {
    const code = (error as { code?: string } | null)?.code ?? "";
    console.error("[intcp-mail] newsletter mail failed" + (code ? " (" + code + ")" : ""));
    return false;
  }
  const capture = captureFilePath();
  if (capture) {
    try {
      await appendFile(
        capture,
        JSON.stringify({ to: email, subject: mail.subject, text: mail.text, from, replyTo: REPLY_TO, kind: "newsletter" }) + "\n",
        "utf8",
      );
    } catch {
      console.error("[intcp-mail] capture write failed for newsletter mail");
    }
  }
  return true;
}


/**
 * One-time welcome mail (delivered to each verified user once).
 *
 * Sent exactly once per verified user, tracked in "welcomeMailSend"
 * (unique per user, see db/welcome-mail-schema.sql; the table is also
 * auto-created on first use, same pattern as lib/saved-problems.ts).
 * Triggers live in lib/auth.ts only: a user-update that leaves the
 * account verified (email verification just completed) and a session
 * creation (an already-verified user signing in). There is deliberately
 * no endpoint that can trigger this mail, and unverified users never
 * reserve a row, so verification later still sends it once.
 *
 * From welcome@intcp.online (linked as a Send From identity and
 * verified 28 Dec 2026 — a manual test mail from welcome@ arrived;
 * before activation it was rejected with 550 EENVELOPE, which is why
 * the welcome briefly went out from no-reply@). Verification and
 * password-reset mail still come from no-reply@ (fromAddress()).
 * BCC welcome@intcp.online (the owner's copy lands in the same iCloud
 * inbox the address belongs to — this welcome carries no secret
 * links, unlike verification/reset mail, which keeps no copies),
 * Reply-To help@.
 * A definite transport failure releases the reservation so the next
 * sign-in can retry; a successful hand-off keeps it forever.
 */

const WELCOME_FROM = "welcome@intcp.online";
// Support-inbox / issues notices go from help@intcp.online (Yash order,
// 31 Dec 2026), unlike auth mail (no-reply@ via fromAddress()) and
// welcome mail (welcome@ above).
const SUPPORT_FROM = "help@intcp.online";
const WELCOME_BCC = "welcome@intcp.online";

let ensureWelcomePromise: Promise<void> | null = null;

function ensureWelcomeTable(): Promise<void> {
  if (!ensureWelcomePromise) {
    ensureWelcomePromise = (async () => {
      await dbPool.query(
        'create table if not exists "welcomeMailSend" ("id" text not null primary key, "userId" text not null references "user"("id") on delete cascade, "email" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, unique ("userId"))',
      );
    })().catch((error) => {
      ensureWelcomePromise = null;
      throw error;
    });
  }
  return ensureWelcomePromise;
}

export function siteBaseUrl(): string {
  const configured = process.env.BETTER_AUTH_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return configured.replace(/\/+$/, "");
      }
    } catch {
      // fall through to the canonical production origin
    }
  }
  return "https://intcp.online";
}

function welcomeText(name: string): string {
  // Personalised greeting intentionally dropped: the live template is the
  // exact Cosmos-style preview Yash approved on 28 Dec 2026 ("perfect!").
  void name;
  const base = siteBaseUrl();
  const problems = base + "/problems";
  const manim = base + "/manim";
  const playground = base + "/yours/playground-entry";
  const collections = base + "/collections";
  return (
    "Welcome to intCP\n\n" +
    "Welcome aboard \u2014 see the idea move, try the dry run, then read the code.\n\n" +
    "We've re-revised your learning experience with a fresh new UI \u2014 walkthroughs, Manim scenes and collections now live in one cleaner workspace.\n\n" +
    "intCP is a place to practise coding by understanding it first \u2014 watch the idea move, follow the dry run, and only then read the code.\n\n" +
    "No solution dumps, no memorising answers. Pick a problem, see how it works step by step, save it to revisit in Yours, and try your own code in the Playground.\n\n" +
    "Explore problems: " + problems + "\n\n" +
    "Or jump straight in:\n" +
    "Manim: " + manim + "\n" +
    "Playground: " + playground + "\n" +
    "Collections: " + collections + "\n\n" +
    "Questions? Just reply to this email, or write to help@intcp.online.\n\n" +
    "You are receiving this one-time welcome because your intCP email was verified.\n\n" +
    "\u2014 intCP\n" +
    base + "\n"
  );
}

function welcomeHtml(name: string): string {
  // Same approved-preview note as welcomeText above: no personalisation.
  void name;
  const base = siteBaseUrl();
  return (
    "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
    "<meta name=\"color-scheme\" content=\"light only\">" +
    "<title>Welcome to intCP</title></head>" +
    '<body style="margin:0;padding:0;background-color:#faf9f7;-webkit-font-smoothing:antialiased;">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Welcome aboard \u2014 see the idea move, try the dry run, then read the code.</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#faf9f7;">' +
    '<tr><td align="center" style="padding:44px 20px 52px;">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;">' +
    // logo: dotted intCP wordmark, hosted (no data URI live: some mail
    // clients strip data URIs in a live email body)
    '<tr><td align="center" style="padding:0 0 6px;">' +
    '<img src="' + escapeHtml(base + "/welcome-logo.jpg") + '" width="280" height="100" alt="intCP" style="display:block;border:0;width:280px;max-width:80vw;height:auto;">' +
    "</td></tr>" +
    '<tr><td align="center" style="padding:0 0 30px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:3px;color:#a8a29e;">PRACTISE BY UNDERSTANDING</td></tr>' +
    '<tr><td style="font-family:Georgia,\'Times New Roman\',serif;font-size:38px;line-height:1.15;color:#1c1917;padding:0 8px 18px;">Welcome to intCP</td></tr>' +
    '<tr><td style="font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.65;color:#57534e;padding:0 8px 16px;">We\'ve re-revised your learning experience with a fresh new UI \u2014 walkthroughs, Manim scenes and collections now live in one cleaner workspace.</td></tr>' +
    '<tr><td style="font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.65;color:#57534e;padding:0 8px 16px;">intCP is a place to practise coding by understanding it first \u2014 watch the idea move, follow the dry run, and only then read the code.</td></tr>' +
    '<tr><td style="font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.65;color:#57534e;padding:0 8px 30px;">No solution dumps, no memorising answers. Pick a problem, see how it works step by step, save it to revisit in Yours, and try your own code in the Playground.</td></tr>' +
    '<tr><td style="padding:0 8px 8px;">' +
    '<table role="presentation" cellpadding="0" cellspacing="0"><tr>' +
    '<td style="border-radius:999px;background-color:#1c1917;">' +
    '<a href="' + escapeHtml(base + "/problems") + '" style="display:block;padding:14px 32px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;line-height:1;color:#ffffff;text-decoration:none;border-radius:999px;">Explore problems</a>' +
    "</td></tr></table>" +
    "</td></tr>" +
    '<tr><td style="font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:14px;color:#78716c;padding:16px 8px 0;">' +
    "Or jump straight in: " +
    '<a href="' + escapeHtml(base + "/manim") + '" style="color:#1c1917;font-weight:600;text-decoration:underline;">Manim</a> &middot; ' +
    '<a href="' + escapeHtml(base + "/yours/playground-entry") + '" style="color:#1c1917;font-weight:600;text-decoration:underline;">Playground</a> &middot; ' +
    '<a href="' + escapeHtml(base + "/collections") + '" style="color:#1c1917;font-weight:600;text-decoration:underline;">Collections</a>' +
    "</td></tr>" +
    '<tr><td style="font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#a8a29e;border-top:1px solid #e7e5e4;margin-top:36px;padding:22px 8px 0;">' +
    "Questions? Just reply to this email, or write to help@intcp.online.<br>" +
    "You are receiving this one-time welcome because your intCP email was verified." +
    "</td></tr>" +
    "</table>" +
    '<p style="margin:28px 0 0;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:11px;color:#c4beb8;">intcp.online</p>' +
    "</td></tr></table></body></html>"
  );
}

/**
 * Send the welcome mail iff this user is verified and has no welcome
 * row yet. Never throws. Returns true only when actually sent.
 */
export async function sendWelcomeOnceForUser(userId: string): Promise<boolean> {
  try {
    await ensureWelcomeTable();
    const found = await dbPool.query(
      'select id, email, name, "emailVerified" from "user" where id = $1',
      [userId],
    );
    const row = found.rows[0] as
      | { id: string; email: string; name?: string | null; emailVerified?: boolean }
      | undefined;
    if (!row || row.emailVerified !== true) return false;
    const email = normalizeEmail(row.email ?? "");
    if (!isValidEmail(email)) return false;

    const transporter = createTransporter();
    if (!transporter) {
      console.error("[intcp-mail] welcome mail not sent (transport not configured)");
      return false;
    }

    const reserved = await dbPool.query(
      'insert into "welcomeMailSend" (id, "userId", email) values ($1, $2, $3) on conflict ("userId") do nothing returning id',
      [randomUUID(), row.id, email],
    );
    if (reserved.rows.length === 0) return false; // already welcomed

    const rawName = typeof row.name === "string" ? row.name.trim() : "";
    const firstName = rawName ? rawName.split(/\s+/)[0] : "";
    const greeting = firstName ? ", " + escapeHtml(firstName) : "";
    const greetingText = firstName ? ", " + firstName : "";

    try {
      await transporter.sendMail({
        from: "intCP <" + WELCOME_FROM + ">",
        to: email,
        bcc: WELCOME_BCC,
        replyTo: REPLY_TO,
        subject: "Welcome to intCP",
        text: welcomeText(greetingText),
        html: welcomeHtml(greeting),
      });
    } catch (error) {
      const code = (error as { code?: string } | null)?.code ?? "";
      console.error("[intcp-mail] welcome mail failed" + (code ? " (" + code + ")" : ""));
      // Definite failure: release the reservation so the next sign-in retries.
      try {
        await dbPool.query('delete from "welcomeMailSend" where "userId" = $1', [row.id]);
      } catch {
        console.error("[intcp-mail] could not release welcome reservation");
      }
      return false;
    }

    const capture = captureFilePath();
    if (capture) {
      try {
        await appendFile(
          capture,
          JSON.stringify({
            to: email,
            subject: "Welcome to intCP",
            text: welcomeText(greetingText),
            html: welcomeHtml(greeting),
            from: "intCP <" + WELCOME_FROM + ">",
            bcc: WELCOME_BCC,
            replyTo: REPLY_TO,
          }) + "\n",
          "utf8",
        );
      } catch {
        console.error("[intcp-mail] capture write failed for welcome mail");
      }
    }
    return true;
  } catch {
    console.error("[intcp-mail] welcome mail failed unexpectedly");
    return false;
  }
}


/**
 * Support-inbox notices (lib/inbox.ts): issue notices to the owner for
 * each user message and reply notices to the user for each admin reply.
 * From help@intcp.online (SUPPORT_FROM); Reply-To is also help@.
 * Like the newsletter send, these are user-triggered from the inbox (the
 * inbox send cap bounds them) and ride the same iCloud SMTP identity and
 * local-test capture transport as the auth mail. Best-effort: returns
 * false instead of throwing so a mail failure never fails an inbox send
 * whose row is already saved.
 */
export async function sendSupportNoticeMail(mail: {
  to: string;
  subject: string;
  text: string;
}): Promise<boolean> {
  const email = normalizeEmail(mail.to);
  if (!isValidEmail(email)) return false;
  const transporter = createTransporter();
  if (!transporter) {
    console.error("[intcp-mail] support notice not sent (transport not configured)");
    return false;
  }
  const from = "intCP <" + SUPPORT_FROM + ">";
  try {
    await transporter.sendMail({
      from,
      to: email,
      replyTo: REPLY_TO,
      subject: sanitizeMailSubject(mail.subject).slice(0, 200),
      text: mail.text,
    });
  } catch (error) {
    const code = (error as { code?: string } | null)?.code ?? "";
    console.error("[intcp-mail] support notice failed" + (code ? " (" + code + ")" : ""));
    return false;
  }
  const capture = captureFilePath();
  if (capture) {
    try {
      await appendFile(
        capture,
        JSON.stringify({ to: email, subject: sanitizeMailSubject(mail.subject).slice(0, 200), text: mail.text, from, replyTo: REPLY_TO, kind: "support-notice" }) + "\n",
        "utf8",
      );
    } catch {
      console.error("[intcp-mail] capture write failed for support notice");
    }
  }
  return true;
}
