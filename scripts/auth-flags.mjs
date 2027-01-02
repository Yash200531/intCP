// Phase 5 owner-only review queue for signup flags (lib/auth-guard.ts).
// Run on the VM with the server env available:
//   npm run auth:flags            list pending flags, highest score first
//   npm run auth:flags -- <id>    mark one flag reviewed (clears any
//                                 signup block tied to it)
// DATABASE_URL is read from the process env, else from a local env file
// (.env.local, .env, or /opt/intcp/.env on the VM). Values are never
// printed. This is the ONLY review surface: flags are never shown to
// the flagged user, and nothing is banned silently - a pending flag
// score >= 90 pauses signups from that IP hash until Yash resolves it
// here (or deletes the row in SQL).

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
  console.error("auth-flags: DATABASE_URL is not set (env or env file)");
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  const hasTable = await client.query(
    "select to_regclass('public.\"authFlag\"') as reg",
  );
  if (!hasTable.rows[0]?.reg) {
    console.log("auth-flags: authFlag table does not exist yet (apply db/auth-hardening-schema.sql)");
    process.exit(0);
  }
  const target = process.argv[2];
  if (target) {
    const updated = await client.query(
      "update \"authFlag\" set status = 'reviewed', \"reviewedAt\" = now() where id = $1 and status = 'pending'",
      [target],
    );
    console.log(
      updated.rowCount > 0
        ? "flag " + target + " marked reviewed"
        : "flag " + target + " not found or already reviewed",
    );
  } else {
    const flags = await client.query(
      "select id, email, username, score, reasons, \"createdAt\" from \"authFlag\" where status = 'pending' order by score desc, \"createdAt\" asc limit 50",
    );
    if (flags.rows.length === 0) {
      console.log("auth-flags: no pending flags");
    } else {
      for (const row of flags.rows) {
        console.log(
          row.id +
            " | score " + row.score +
            " | " + (row.email ?? "-") +
            " | user " + (row.username ?? "-") +
            " | " + row.reasons +
            " | " + new Date(row.createdAt).toISOString(),
        );
      }
    }
  }
} finally {
  await client.end();
}
