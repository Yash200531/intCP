// One-off revised-welcome resend (ordered by Yash, 31 Dec 2026):
// sends the updated welcome mail (lib/mail.ts welcomeText/welcomeHtml,
// including the new-UI line and the hosted dotted logo) FROM
// welcome@intcp.online to every verified user who already received the
// original welcome (a "welcomeMailSend" row exists), excluding blocked
// users. Test accounts are included. Run on the VM with the server env
// (/opt/intcp/.env), normally via the deploy workflow's manual-dispatch
// resend step — never automatically on a push/deploy.
//
//   RESEND_WELCOME_MODE=dry node scripts/resend-revised-welcome.mjs
//   RESEND_WELCOME_MODE=send node scripts/resend-revised-welcome.mjs
//
// Defaults to dry (counts + rendering checks only, sends nothing).
// Env is read from the process env, else an env file (.env.local, .env,
// /opt/intcp/.env). Secret values are never printed, and recipient
// addresses are never logged (the repo and its CI logs are public) —
// only counts, per-index results and SMTP message ids.

import { existsSync, readFileSync } from "node:fs";
import pg from "pg";
import nodemailer from "nodemailer";

const WELCOME_FROM = "welcome@intcp.online";
const WELCOME_BCC = "welcome@intcp.online";
const REPLY_TO = "help@intcp.online";
const SUBJECT = "Welcome to intCP";
const NEW_UI_LINE =
  "We've re-revised your learning experience with a fresh new UI \u2014 walkthroughs, Manim scenes and collections now live in one cleaner workspace.";

function readEnvFile(path) {
  const values = {};
  try {
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
  } catch {
    return values; // unreadable env file (e.g. server .env as another user): skip it
  }
}

function envValue(key) {
  if (process.env[key]) return process.env[key];
  for (const candidate of [".env.local", ".env", "/opt/intcp/shared/.env", "/opt/intcp/.env"]) {
    if (existsSync(candidate)) {
      const fromFile = readEnvFile(candidate)[key];
      if (fromFile) return fromFile;
    }
  }
  return "";
}

function siteBaseUrl() {
  const configured = envValue("BETTER_AUTH_URL").trim();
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

function isLoopbackBase() {
  try {
    const host = new URL(siteBaseUrl()).hostname;
    return ["localhost", "127.0.0.1", "::1"].includes(host);
  } catch {
    return false;
  }
}

// Rendering mirrors lib/mail.ts welcomeText/welcomeHtml (keep in sync;
// the script cannot import the TS module directly).
function welcomeText() {
  const base = siteBaseUrl();
  return (
    "Welcome to intCP\n\n" +
    "Welcome aboard \u2014 see the idea move, try the dry run, then read the code.\n\n" +
    NEW_UI_LINE +
    "\n\n" +
    "intCP is a place to practise coding by understanding it first \u2014 watch the idea move, follow the dry run, and only then read the code.\n\n" +
    "No solution dumps, no memorising answers. Pick a problem, see how it works step by step, save it to revisit in Yours, and try your own code in the Playground.\n\n" +
    "Explore problems: " + base + "/problems\n\n" +
    "Or jump straight in:\n" +
    "Manim: " + base + "/manim\n" +
    "Playground: " + base + "/playground\n" +
    "Collections: " + base + "/collections\n\n" +
    "Questions? Just reply to this email, or write to help@intcp.online.\n\n" +
    "You are receiving this one-time welcome because your intCP email was verified.\n\n" +
    "\u2014 intCP\n" + base + "\n"
  );
}

function welcomeHtml() {
  const base = siteBaseUrl();
  const para = (padding, text) =>
    '<tr><td style="font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.65;color:#57534e;padding:' +
    padding +
    ';">' +
    text +
    "</td></tr>";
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
    '<tr><td align="center" style="padding:0 0 6px;">' +
    '<img src="' + base + '/welcome-logo.jpg" width="280" height="100" alt="intCP" style="display:block;border:0;width:280px;max-width:80vw;height:auto;">' +
    "</td></tr>" +
    '<tr><td align="center" style="padding:0 0 30px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:3px;color:#a8a29e;">PRACTISE BY UNDERSTANDING</td></tr>' +
    '<tr><td style="font-family:Georgia,\'Times New Roman\',serif;font-size:38px;line-height:1.15;color:#1c1917;padding:0 8px 18px;">Welcome to intCP</td></tr>' +
    para("0 8px 16px", NEW_UI_LINE) +
    para("0 8px 16px", "intCP is a place to practise coding by understanding it first \u2014 watch the idea move, follow the dry run, and only then read the code.") +
    para("0 8px 30px", "No solution dumps, no memorising answers. Pick a problem, see how it works step by step, save it to revisit in Yours, and try your own code in the Playground.") +
    '<tr><td style="padding:0 8px 8px;">' +
    '<table role="presentation" cellpadding="0" cellspacing="0"><tr>' +
    '<td style="border-radius:999px;background-color:#1c1917;">' +
    '<a href="' + base + '/problems" style="display:block;padding:14px 32px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;line-height:1;color:#ffffff;text-decoration:none;border-radius:999px;">Explore problems</a>' +
    "</td></tr></table>" +
    "</td></tr>" +
    '<tr><td style="font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:14px;color:#78716c;padding:16px 8px 0;">' +
    "Or jump straight in: " +
    '<a href="' + base + '/manim" style="color:#1c1917;font-weight:600;text-decoration:underline;">Manim</a> &middot; ' +
    '<a href="' + base + '/playground" style="color:#1c1917;font-weight:600;text-decoration:underline;">Playground</a> &middot; ' +
    '<a href="' + base + '/collections" style="color:#1c1917;font-weight:600;text-decoration:underline;">Collections</a>' +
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

const modeRaw = (process.env.RESEND_WELCOME_MODE || "dry").trim().toLowerCase();
const mode = modeRaw === "send" ? "send" : "dry";

const connectionString = envValue("DATABASE_URL");
if (!connectionString) {
  console.error("[welcome-resend] DATABASE_URL is not set (env or env file)");
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  const hasBlockedTable = await client.query(
    "select to_regclass('public.\"adminBlockedUser\"') as reg",
  );
  const blockedClause = hasBlockedTable.rows[0]?.reg
    ? ' and not exists (select 1 from "adminBlockedUser" b where b."userId" = u.id or lower(b.email) = lower(u.email))'
    : "";
  const basisQuery =
    'select u.id, u.email from "user" u ' +
    'inner join "welcomeMailSend" w on w."userId" = u.id ' +
    'where u."emailVerified" = true' +
    blockedClause +
    ' order by u."createdAt" asc';
  const basisNoBlockedQuery =
    'select count(*)::int as c from "user" u ' +
    'inner join "welcomeMailSend" w on w."userId" = u.id ' +
    'where u."emailVerified" = true';
  const totalUsers = await client.query('select count(*)::int as c from "user"');
  const totalVerified = await client.query(
    'select count(*)::int as c from "user" where "emailVerified" = true',
  );
  const basisNoBlocked = await client.query(basisNoBlockedQuery);
  const audience = await client.query(basisQuery);

  const text = welcomeText();
  const html = welcomeHtml();
  const smtpUser = envValue("SMTP_USER").trim();
  const smtpPass = envValue("SMTP_PASS");
  const smtpConfigured = Boolean(smtpUser && smtpPass);

  console.log("[welcome-resend] mode=" + mode);
  console.log("[welcome-resend] basis=verified users with a welcomeMailSend row, excluding blocked; test accounts included");
  console.log("[welcome-resend] totalUsers=" + totalUsers.rows[0].c);
  console.log("[welcome-resend] totalVerified=" + totalVerified.rows[0].c);
  console.log("[welcome-resend] welcomedVerifiedBeforeBlockedExclusion=" + basisNoBlocked.rows[0].c);
  console.log("[welcome-resend] recipients=" + audience.rows.length);
  console.log("[welcome-resend] from=intCP <" + WELCOME_FROM + "> bcc=" + WELCOME_BCC + " replyTo=" + REPLY_TO);
  console.log("[welcome-resend] subject=" + SUBJECT);
  console.log("[welcome-resend] smtpConfigured=" + smtpConfigured);
  console.log("[welcome-resend] siteBase=" + siteBaseUrl() + " loopback=" + isLoopbackBase());
  console.log("[welcome-resend] htmlHasHostedLogo=" + html.includes("/welcome-logo.jpg"));
  console.log("[welcome-resend] htmlHasNewUiLine=" + html.includes(NEW_UI_LINE));
  console.log("[welcome-resend] textHasNewUiLine=" + text.includes(NEW_UI_LINE));

  if (mode === "dry") {
    console.log("[welcome-resend] dry run only — nothing sent");
    console.log("[welcome-resend] --- text body preview (first 6 lines) ---");
    for (const line of text.split("\n").slice(0, 6)) console.log(line);
    await client.end();
    process.exit(0);
  }

  // send mode guards
  if (isLoopbackBase()) {
    console.error("[welcome-resend] refusing to send from a loopback-base (local/test) environment");
    await client.end();
    process.exit(1);
  }
  if (!smtpConfigured) {
    console.error("[welcome-resend] refusing to send: SMTP_USER/SMTP_PASS not configured (transport not configured)");
    await client.end();
    process.exit(1);
  }
  if (audience.rows.length === 0) {
    console.error("[welcome-resend] no recipients in basis — nothing sent");
    await client.end();
    process.exit(1);
  }

  const portRaw = Number.parseInt(envValue("SMTP_PORT") || "587", 10);
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 587;
  const transporter = nodemailer.createTransport({
    host: envValue("SMTP_HOST").trim() || "smtp.mail.me.com",
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: smtpUser, pass: smtpPass },
  });

  let sent = 0;
  let failed = 0;
  let index = 0;
  for (const row of audience.rows) {
    index += 1;
    const email = String(row.email ?? "").trim().toLowerCase();
    try {
      const info = await transporter.sendMail({
        from: "intCP <" + WELCOME_FROM + ">",
        to: email,
        bcc: WELCOME_BCC,
        replyTo: REPLY_TO,
        subject: SUBJECT,
        text,
        html,
      });
      sent += 1;
      console.log(
        "[welcome-resend] " + index + "/" + audience.rows.length +
        " ok messageId=" + (info.messageId || "none") +
        " accepted=" + (info.accepted || []).length,
      );
    } catch (error) {
      failed += 1;
      const code = (error && error.code) || "unknown";
      console.log(
        "[welcome-resend] " + index + "/" + audience.rows.length +
        " FAILED code=" + code,
      );
    }
  }
  console.log("[welcome-resend] DONE sent=" + sent + " failed=" + failed + " recipients=" + audience.rows.length);
  await client.end();
  process.exit(failed > 0 ? 1 : 0);
} catch (error) {
  console.error("[welcome-resend] fatal: " + ((error && error.code) || "error"));
  try { await client.end(); } catch { /* already closed */ }
  process.exit(1);
}
