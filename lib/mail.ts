import { randomUUID } from "node:crypto";
import { appendFile } from "node:fs/promises";
import nodemailer from "nodemailer";
import { dbPool } from "./db";
import { extractClientIp, hashIp } from "./client-ip";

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
 * The slot is reserved (row inserted) before sending, so a failed SMTP
 * attempt still counts; if the guard table/DB is unavailable the guard
 * fails closed and suppresses the send.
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

/**
 * Reserve one mail slot inside a transaction (per-email then per-IP
 * advisory locks, always in that order). Returns true only when the
 * send may proceed. Fails closed (false) on any DB error.
 */
async function reserveMailSlot(email: string, purpose: MailPurpose, ipHash: string) {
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
      return false;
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
        return false;
      }
    }

    const ipRecent = await client.query(
      "select count(*)::int as count from \"authMailSend\" where \"ipHash\" = $1 and \"createdAt\" > now() - interval '1 hour'",
      [ipHash],
    );
    const ipCount = Number(ipRecent.rows[0]?.count ?? 0);
    if (ipCount >= HOURLY_MAX_PER_IP) {
      await client.query("commit");
      return false;
    }

    await client.query(
      "insert into \"authMailSend\" (id, email, purpose, \"ipHash\") values ($1, $2, $3, $4)",
      [randomUUID(), email, purpose, ipHash],
    );
    await client.query("commit");
    return true;
  } catch {
    try {
      await client.query("rollback");
    } catch {
      // connection already broken; nothing to roll back
    }
    console.error("[intcp-mail] guard unavailable; suppressing " + purpose + " mail");
    return false;
  } finally {
    client.release();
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
};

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
  const ipHash = hashIp(extractClientIp(mail.request));
  const allowed = await reserveMailSlot(email, mail.purpose, ipHash);
  if (!allowed) return false;

  const transporter = createTransporter();
  if (!transporter) {
    console.error("[intcp-mail] " + mail.purpose + " mail not sent (transport not configured)");
    return false;
  }
  try {
    await transporter.sendMail({
      from: "intCP \u003c" + fromAddress() + "\u003e",
      to: email,
      replyTo: REPLY_TO,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
  } catch (error) {
    const code = (error as { code?: string } | null)?.code ?? "";
    console.error("[intcp-mail] " + mail.purpose + " mail failed" + (code ? " (" + code + ")" : ""));
    return false;
  }

  const capture = captureFilePath();
  if (capture) {
    try {
      await appendFile(
        capture,
        JSON.stringify({ to: email, subject: mail.subject, text: mail.text, html: mail.html }) + "\n",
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
