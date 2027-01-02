// Read-only welcome-mail log check (Yash, 31 Dec 2026). SELECTs only:
// no DB writes, no mail sent. Emails masked (repo/CI logs are public).
// Run on the VM via deploy workflow manual welcome_logs=check step.
import { existsSync, readFileSync } from "node:fs";
import pg from "pg";

function readEnvFile(path) {
  const values = {};
  try {
    for (const line of readFileSync(path, "utf8").split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const eq = t.indexOf("=");
      if (eq === -1) continue;
      let v = t.slice(eq + 1).trim();
      if (v.length >= 2 && v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
      values[t.slice(0, eq).trim()] = v;
    }
  } catch { /* unreadable env file: skip */ }
  return values;
}

function envValue(key) {
  if (process.env[key]) return process.env[key];
  for (const c of [".env.local", ".env", "/opt/intcp/shared/.env", "/opt/intcp/.env"]) {
    if (existsSync(c)) {
      const v = readEnvFile(c)[key];
      if (v) return v;
    }
  }
  return "";
}

function maskEmail(email) {
  const e = String(email ?? "").trim().toLowerCase();
  const at = e.indexOf("@");
  if (at < 1) return "(invalid)";
  return e.slice(0, 1) + "***@" + e.slice(at + 1);
}

function domainOf(email) {
  const e = String(email ?? "").trim().toLowerCase();
  const at = e.indexOf("@");
  return at >= 0 ? e.slice(at + 1) : "";
}

const connectionString = envValue("DATABASE_URL");
if (!connectionString) {
  console.error("[welcome-logs] DATABASE_URL is not set");
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  const counts = await client.query(
    'select (select count(*)::int from "user") as total_users,' +
    ' (select count(*)::int from "user" where "emailVerified" = true) as total_verified,' +
    ' (select count(*)::int from "welcomeMailSend") as welcome_rows'
  );
  console.log("[welcome-logs] counts=" + JSON.stringify(counts.rows[0]));

  const hasBlocked = await client.query(
    "select to_regclass('public.\"adminBlockedUser\"') as reg"
  );
  const blockedExpr = hasBlocked.rows[0]?.reg
    ? 'exists(select 1 from "adminBlockedUser" b where b."userId" = u.id or lower(b.email) = lower(u.email))'
    : 'false';

  // Resend basis order (matches scripts/resend-revised-welcome.mjs):
  // verified + has welcome row + not blocked, order by user createdAt asc.
  const basis = await client.query(
    'select u.id from "user" u inner join "welcomeMailSend" w on w."userId" = u.id ' +
    'where u."emailVerified" = true and not ' + blockedExpr.replaceAll('"userId"', '"userId"') +
    ' order by u."createdAt" asc'
  );
  const basisIndex = new Map();
  basis.rows.forEach((r, i) => basisIndex.set(String(r.id), i + 1));

  const rowsRes = await client.query(
    'select w.email, w."createdAt" as welcome_at, w."userId", u.username, ' +
    'u."displayUsername", u.name, u."emailVerified", u."createdAt" as user_created_at, ' +
    blockedExpr + ' as blocked ' +
    'from "welcomeMailSend" w left join "user" u on u.id = w."userId" ' +
    'order by w."createdAt" asc'
  );
  console.log("[welcome-logs] basisRecipients=" + basis.rows.length);
  rowsRes.rows.forEach((r, i) => {
    const iso = (d) => (d ? new Date(d).toISOString() : "null");
    console.log(
      "[welcome-logs] row " + (i + 1) +
      " welcomeAtUTC=" + iso(r.welcome_at) +
      " userCreatedAtUTC=" + iso(r.user_created_at) +
      " email=" + maskEmail(r.email) +
      " domain=" + domainOf(r.email) +
      " username=" + (r.username ?? "") +
      " displayUsername=" + (r.displayUsername ?? "") +
      " name=" + (r.name ?? "") +
      " emailVerified=" + String(r.emailVerified) +
      " blocked=" + String(r.blocked) +
      " resendIndex=" + (basisIndex.get(String(r.userId ?? "")) ?? "-") +
      " userPresent=" + String(Boolean(r.username || r.emailVerified !== null))
    );
  });
  console.log("[welcome-logs] DONE rows=" + rowsRes.rows.length);
  await client.end();
} catch (error) {
  console.error("[welcome-logs] fatal: " + ((error && error.code) || "error"));
  try { await client.end(); } catch { /* ignore */ }
  process.exit(1);
}
