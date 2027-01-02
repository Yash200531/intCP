// Legacy dual-read DB regression (Phase A, local only).
//
// Seeds DISPOSABLE test-DB rows stored under the pre-R2 legacy hash
// (legacyHashIp of the raw cf spelling), then drives the REAL guard
// paths (inspectAuthRequest + guardBeforeAuth in lib/auth-guard.ts,
// sendVerificationMail in lib/mail.ts) and proves those historical
// rows still count:
//   - authRateAttempt legacy rows still trip sign-in id+ip and
//     reset-complete per-IP limits (429), and are left untouched
//     (nothing rewrites history); new attempt rows use the new hash.
//   - a seeded pending score>=90 authFlag still blocks sign-up (403).
//   - seeded authMailSend legacy rows still hit the per-IP hourly
//     mail cap (suppressed, nothing captured/sent).
//   - seeded email_verify_failed authAuditLog rows (under BOTH the
//     legacy hash and the new audit hash) still trigger
//     repeated_verify_failures scoring on sign-up.
//
// Safety: refuses to run unless DUAL_READ_TEST_DB=1,
// DUAL_READ_FRESH_DB=1 and DATABASE_URL points at a loopback database
// whose name contains "test". Before touching anything it verifies the
// database is FRESHLY CREATED and EMPTY (zero user tables in any
// non-system schema) and refuses any existing/populated database, so
// its drops can never hit real data. It then drops/recreates only its
// own tables in that disposable DB. Never run this against production.
// The script sets a throwaway test salt
// before importing the transpiled lib modules; no real secret is used
// or printed (only equality/inequality of hashes is asserted).
//
// Usage:
//   initdb temp cluster on 127.0.0.1, createdb intcp_dual_test (leave it
//   EMPTY — do not reuse a database that already has tables), then
//   DUAL_READ_TEST_DB=1 DUAL_READ_FRESH_DB=1 DATABASE_URL=postgres://testuser@127.0.0.1:PORT/intcp_dual_test \
//     node scripts/legacy-dual-read-db-regression.mjs
// Exit 1 on any FAIL. Transpiled mirror dir is removed on exit.

// --- refuse anything but a disposable loopback test DB ---
if (process.env.DUAL_READ_TEST_DB !== "1" || process.env.DUAL_READ_FRESH_DB !== "1" || !process.env.DATABASE_URL) {
  console.error("FAIL setup: set DUAL_READ_TEST_DB=1 and DUAL_READ_FRESH_DB=1 and DATABASE_URL to a freshly created empty disposable test DB");
  process.exit(1);
}
let dbUrl;
try {
  dbUrl = new URL(process.env.DATABASE_URL);
} catch {
  console.error("FAIL setup: DATABASE_URL is not a URL");
  process.exit(1);
}
if (!["127.0.0.1", "localhost", "::1"].includes(dbUrl.hostname) || !dbUrl.pathname.includes("test")) {
  console.error("FAIL setup: DATABASE_URL must be loopback and name a *test* database");
  process.exit(1);
}

// --- test-only env, set before importing lib modules ---
process.env.NODE_ENV = "production";
process.env.BETTER_AUTH_SECRET = "dual-read-regression-test-secret-0123456789";
process.env.BETTER_AUTH_URL = "http://localhost:3000";
delete process.env.INTCP_ADMIN_EMAILS;
delete process.env.SMTP_USER;
delete process.env.SMTP_PASS;
delete process.env.SMTP_HOST;

import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const ts = require("typescript");

const captureFile = join(tmpdir(), `intcp-dual-capture-${process.pid}.jsonl`);
process.env.AUTH_MAIL_CAPTURE_FILE = captureFile;
try { unlinkSync(captureFile); } catch { /* fresh start */ }

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -- " + detail : ""}`);
  if (!ok) failures += 1;
}

// --- transpile the real lib modules into a temp ESM mirror ---
const buildDir = mkdtempSync(join(repoRoot, ".dual-read-build-"));
const LIB_FILES = ["client-ip", "db", "disposable-emails", "common-passwords", "mail", "auth", "admin", "auth-guard", "verify-poll"];
let dbPool = null;
try {
  for (const name of LIB_FILES) {
    const src = readFileSync(join(repoRoot, `lib/${name}.ts`), "utf8");
    const { outputText } = ts.transpileModule(src, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    });
    const rewritten = outputText.replace(/from\s+(["'])(\.\/[^"']+)\1/g, (m, q, spec) => `from ${q}${spec}.mjs${q}`);
    writeFileSync(join(buildDir, `${name}.mjs`), rewritten);
  }
  const cip = await import(pathToFileURL(join(buildDir, "client-ip.mjs")).href);
  const guard = await import(pathToFileURL(join(buildDir, "auth-guard.mjs")).href);
  const mail = await import(pathToFileURL(join(buildDir, "mail.mjs")).href);
  ({ dbPool } = await import(pathToFileURL(join(buildDir, "db.mjs")).href));

  const legacyOf = (ip) => cip.legacyHashIp(ip);
  const rateOf = (ip) => cip.hashRateLimitIp(ip);

  // --- freshness gate: refuse any existing/populated database.
  // A freshly created DB has zero user tables in non-system schemas;
  // anything else (real app DB, reused test DB, restored dump) is
  // refused BEFORE any DROP below can run. ---
  const freshRow = (await dbPool.query(
    "select count(*)::int as n from information_schema.tables where table_schema not in ('pg_catalog','information_schema')",
  )).rows[0];
  if (!freshRow || Number(freshRow.n) !== 0) {
    throw new Error(
      `refusing to run: target database is not freshly created/empty (non-system tables=${freshRow?.n ?? "unknown"}); create a brand-new empty test database first`,
    );
  }

  // --- disposable schema: minimal user table + mail table; the real
  // ensureHardeningTables()/ensureAdminTables() create the rest. ---
  await dbPool.query('drop table if exists "authFlag", "authRateAttempt", "authAuditLog", "authMailSend", "authLoginFailure", "adminBlockedUser", "adminAuditLog", "welcomeMailSend", "newsletterRecipient", "newsletterCampaign", "cookieBannerSettings", "announcementBannerSettings", "savedProblem" cascade');
  await dbPool.query('drop table if exists "user" cascade');
  await dbPool.query('create table "user" (id text primary key, email text not null, username text, "displayUsername" text, name text, "emailVerified" boolean not null default false, "createdAt" timestamptz not null default now())');
  await dbPool.query('create table "authMailSend" ("id" text not null primary key, "email" text not null, "purpose" text not null, "ipHash" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null)');
  await guard.ensureHardeningTables();

  const makeReq = (path, body, ip) => new Request(`http://localhost:3000/api/auth${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip },
    body: JSON.stringify(body),
  });
  const runGuard = async (path, body, ip) => guard.guardBeforeAuth(await guard.inspectAuthRequest(makeReq(path, body, ip)));
  const codeOf = async (res) => {
    if (!res) return null;
    try { return (await res.clone().json())?.code ?? null; } catch { return null; }
  };
  const countWhere = async (sql, params) => Number((await dbPool.query(sql, params)).rows[0]?.count ?? 0);

  // --- A1: legacy sign-in id+ip attempts still count (429) ---
  const IP_A1 = "203.0.113.77";
  for (let i = 0; i < 5; i++) {
    await dbPool.query(
      'insert into "authRateAttempt" (id, purpose, identifier, "ipHash") values ($1, $2, $3, $4)',
      [randomUUID(), "sign-in", "legacyvictim@example.com", legacyOf(IP_A1)],
    );
  }
  const rA1 = await runGuard("/sign-in/email", { email: "legacyvictim@example.com", password: "whatever" }, IP_A1);
  check("DB A1: 5 seeded legacy sign-in id+ip attempts still block (429 RATE_LIMITED)",
    rA1?.status === 429 && (await codeOf(rA1)) === "RATE_LIMITED", `status=${rA1?.status}`);
  check("DB A1: seeded legacy rows untouched (no historical rewrite)",
    (await countWhere('select count(*)::int as count from "authRateAttempt" where purpose=$1 and "ipHash"=$2', ["sign-in", legacyOf(IP_A1)])) === 5);
  const rA1c = await runGuard("/sign-in/email", { email: "legacyvictim@example.com", password: "whatever" }, "203.0.113.88");
  check("DB A1 control: same identifier from a different IP is not blocked (null)", rA1c === null);

  // --- A2: legacy reset-complete per-IP attempts still count (429) ---
  const IP_A2 = "203.0.113.78";
  for (let i = 0; i < 5; i++) {
    await dbPool.query(
      'insert into "authRateAttempt" (id, purpose, identifier, "ipHash") values ($1, $2, $3, $4)',
      [randomUUID(), "reset-complete", "whoever@example.com", legacyOf(IP_A2)],
    );
  }
  const rA2 = await runGuard("/reset-password", { resetToken: "t", newPassword: "LongEnough123!" }, IP_A2);
  check("DB A2: 5 seeded legacy reset-complete per-IP attempts still block (429)",
    rA2?.status === 429 && (await codeOf(rA2)) === "RATE_LIMITED", `status=${rA2?.status}`);
  check("DB A2: blocked attempt recorded under the NEW rate hash only (writes stay new-only)",
    (await countWhere('select count(*)::int as count from "authRateAttempt" where purpose=$1 and "ipHash"=$2', ["reset-complete", rateOf(IP_A2)])) >= 1);

  // --- B: seeded pending score>=90 flag still blocks sign-up ---
  const IP_B = "203.0.113.79";
  await dbPool.query(
    'insert into "authFlag" (id, email, username, "ipHash", score, reasons, status) values ($1, $2, $3, $4, $5, $6, $7)',
    [randomUUID(), "oldflag@example.com", null, legacyOf(IP_B), 95, "test_seed", "pending"],
  );
  const rB = await runGuard("/sign-up/email", { email: "freshb@example.com", password: "LongEnough123!", name: "B" }, IP_B);
  check("DB B: seeded pending legacy score>=90 flag within 24h still blocks sign-up (403)",
    rB?.status === 403 && (await codeOf(rB)) === "SIGNUP_TEMPORARILY_BLOCKED", `status=${rB?.status}`);
  const rBc = await runGuard("/sign-up/email", { email: "freshb@example.com", password: "LongEnough123!", name: "B" }, "203.0.113.80");
  check("DB B control: same e-mail from a different IP passes the flag check (null)", rBc === null);

  // --- C: seeded legacy authMailSend rows still hit the per-IP cap ---
  const IP_C = "203.0.113.81";
  for (let i = 0; i < 5; i++) {
    await dbPool.query(
      'insert into "authMailSend" (id, email, purpose, "ipHash") values ($1, $2, $3, $4)',
      [randomUUID(), `other${i}@example.com`, "verification", legacyOf(IP_C)],
    );
  }
  const mailReq = (ip) => new Request("http://localhost:3000/api/auth/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip },
    body: "{}",
  });
  const hookData = (email) => ({ user: { id: "u-test", email, name: "T" }, url: "http://localhost:3000/api/auth/verify-email?token=tok", token: "tok" });
  await mail.sendVerificationMail(hookData("target81@example.com"), mailReq(IP_C));
  const captureNow = () => (existsSync(captureFile) ? readFileSync(captureFile, "utf8") : "");
  check("DB C: 5 seeded legacy mail rows still hit the per-IP hourly cap (send suppressed, nothing captured)",
    !captureNow().includes("target81@example.com") &&
    (await countWhere('select count(*)::int as count from "authMailSend" where email=$1', ["target81@example.com"])) === 0);
  const IP_C2 = "203.0.113.82";
  await mail.sendVerificationMail(hookData("target82@example.com"), mailReq(IP_C2));
  const cRow = (await dbPool.query('select "ipHash" from "authMailSend" where email=$1', ["target82@example.com"])).rows[0];
  check("DB C control: unseeded IP sends normally and the reservation stores the NEW rate hash",
    captureNow().includes("target82@example.com") && cRow?.ipHash === rateOf(IP_C2) && cRow?.ipHash !== legacyOf(IP_C2));

  // --- D: seeded email_verify_failed audit rows still score ---
  const seedVerifyFailures = async (ip, hashValue) => {
    for (let i = 0; i < 3; i++) {
      await dbPool.query(
        'insert into "authAuditLog" (id, event, email, "ipHash", status) values ($1, $2, $3, $4, $5)',
        [randomUUID(), "email_verify_failed", "seeded@example.com", hashValue, 401],
      );
    }
  };
  const flagFor = async (email) => (await dbPool.query('select reasons, "ipHash" from "authFlag" where email=$1 order by "createdAt" desc limit 1', [email])).rows[0];

  const IP_D1 = "203.0.113.83";
  await seedVerifyFailures(IP_D1, legacyOf(IP_D1));
  const rD1 = await runGuard("/sign-up/email", { email: "scorefresh83+tag@example.com", password: "LongEnough123!", name: "D" }, IP_D1);
  const fD1 = await flagFor("scorefresh83+tag@example.com");
  check("DB D1: 3 seeded LEGACY verify-failure audit rows trigger repeated_verify_failures scoring (flag written, new rate hash)",
    rD1 === null && typeof fD1?.reasons === "string" && fD1.reasons.includes("repeated_verify_failures") && fD1.ipHash === rateOf(IP_D1),
    `reasons=${fD1?.reasons ?? "none"}`);

  const IP_D2 = "203.0.113.84";
  await seedVerifyFailures(IP_D2, cip.hashIp(IP_D2));
  const rD2 = await runGuard("/sign-up/email", { email: "scorefresh84+tag@example.com", password: "LongEnough123!", name: "D" }, IP_D2);
  const fD2 = await flagFor("scorefresh84+tag@example.com");
  check("DB D2: 3 seeded NEW-AUDIT-hash verify-failure rows trigger scoring (verifyFailures domain fix)",
    rD2 === null && typeof fD2?.reasons === "string" && fD2.reasons.includes("repeated_verify_failures"),
    `reasons=${fD2?.reasons ?? "none"}`);

  const rD3 = await runGuard("/sign-up/email", { email: "scorenone85+tag@example.com", password: "LongEnough123!", name: "D" }, "203.0.113.85");
  const fD3 = await flagFor("scorenone85+tag@example.com");
  check("DB D3 control: no seeded failures -> alias-only score stays below flag threshold (no flag)",
    rD3 === null && !fD3, `flag=${fD3?.reasons ?? "none"}`);

} catch (error) {
  failures += 1;
  console.log(`FAIL  harness error: ${error?.message ?? "unknown"}`);
} finally {
  try { if (dbPool) await dbPool.end(); } catch { /* already closed */ }
  try { rmSync(buildDir, { recursive: true, force: true }); } catch { /* best effort */ }
  try { unlinkSync(captureFile); } catch { /* best effort */ }
}

console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
