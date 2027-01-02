// Phase 4 cleanup (roadmap): accounts that never verify their email stay
// pending and are auto-purged after 7 days; mail-guard rows age out after
// 30 days. Phase 5: rate attempts purge after 7 days, audit rows after
// 30 days, reviewed flags after 90 days (pending flags never purge). Run on the VM with the server env available, e.g. daily from
// cron in Phase 7 (not installed by this script):
//   npm run auth:purge-unverified
// DATABASE_URL is read from the process env, else from a local env file
// (.env.local, .env, /opt/intcp/shared/.env, or legacy /opt/intcp/.env
// on the VM). Values are never
// printed. Deleting a user cascades to their sessions/accounts via the
// schema foreign keys. Only counts are logged - never emails or tokens.

import { existsSync, readFileSync } from "node:fs";
import pg from "pg";

function readEnvFile(path) {
  const values = {};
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
}

function resolveDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  for (const candidate of [".env.local", ".env", "/opt/intcp/shared/.env", "/opt/intcp/.env"]) {
    if (existsSync(candidate)) {
      const fromFile = readEnvFile(candidate).DATABASE_URL;
      if (fromFile) return fromFile;
    }
  }
  return "";
}

const connectionString = resolveDatabaseUrl();
if (!connectionString) {
  console.error("purge-unverified: DATABASE_URL is not set (env or env file)");
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  const users = await client.query(
    "delete from \"user\" where \"emailVerified\" = false and \"createdAt\" " + "\u003c" + " now() - interval '7 days'",
  );
  let mailRows = 0;
  const hasGuardTable = await client.query("select to_regclass('public.\"authMailSend\"') as reg");
  if (hasGuardTable.rows[0]?.reg) {
    const mail = await client.query(
      "delete from \"authMailSend\" where \"createdAt\" " + "\u003c" + " now() - interval '30 days'",
    );
    mailRows = mail.rowCount ?? 0;
  }
  let rateRows = 0;
  let auditRows = 0;
  let reviewedFlags = 0;
  const hasRateTable = await client.query("select to_regclass('public.\"authRateAttempt\"') as reg");
  if (hasRateTable.rows[0]?.reg) {
    const rate = await client.query(
      "delete from \"authRateAttempt\" where \"createdAt\" " + "\u003c" + " now() - interval '7 days'",
    );
    rateRows = rate.rowCount ?? 0;
  }
  const hasAuditTable = await client.query("select to_regclass('public.\"authAuditLog\"') as reg");
  if (hasAuditTable.rows[0]?.reg) {
    const audit = await client.query(
      "delete from \"authAuditLog\" where \"createdAt\" " + "\u003c" + " now() - interval '30 days'",
    );
    auditRows = audit.rowCount ?? 0;
  }
  const hasFlagTable = await client.query("select to_regclass('public.\"authFlag\"') as reg");
  if (hasFlagTable.rows[0]?.reg) {
    const flags = await client.query(
      "delete from \"authFlag\" where status = 'reviewed' and \"reviewedAt\" " + "\u003c" + " now() - interval '90 days'",
    );
    reviewedFlags = flags.rowCount ?? 0;
  }
  const verifications = await client.query(
    "delete from \"verification\" where \"expiresAt\" " + "\u003c" + " now()",
  );
  console.log(
    "purged unverified users: " + (users.rowCount ?? 0) +
    "; old mail records: " + mailRows +
    "; expired verification rows: " + (verifications.rowCount ?? 0) +
    "; old rate records: " + rateRows +
    "; old audit records: " + auditRows +
    "; old reviewed flags: " + reviewedFlags,
  );
} finally {
  await client.end();
}
