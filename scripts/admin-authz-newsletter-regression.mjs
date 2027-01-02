// Admin authz + newsletter-lockdown regression (R2 C6, local only).
// Executes the REAL lib/admin.ts (transpiled in-memory) with stubbed
// session/db/mail modules: no DB, no network, no mail. Verifies the
// Phase 1 admin gating + R1 fail-closed newsletter flag still behave
// after the trusted-IP changes. Usage: node scripts/admin-authz-newsletter-regression.mjs
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const ts = require("typescript");
const dir = join(tmpdir(), `intcp-admin-harness-${process.pid}`);
mkdirSync(dir, { recursive: true });
function transpile(src, out, stubs = {}) {
  const { outputText } = ts.transpileModule(readFileSync(join(repoRoot, src), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  let text = outputText;
  for (const [from, to] of Object.entries(stubs)) text = text.split(`from "${from}"`).join(`from "${to}"`);
  writeFileSync(join(dir, out), text);
}
transpile("lib/client-ip.ts", "client-ip.mjs");
transpile("lib/admin.ts", "admin.mjs", {
  "./auth": "./stub-auth.mjs", "./db": "./stub-db.mjs", "./mail": "./stub-mail.mjs", "./client-ip": "./client-ip.mjs",
});
writeFileSync(join(dir, "stub-auth.mjs"), 'export const auth = { api: { getSession: async () => globalThis.__mockSession ?? null } };\n');
writeFileSync(join(dir, "stub-db.mjs"), 'export const dbPool = { query: async () => { throw new Error("stub db"); }, connect: async () => { throw new Error("stub db"); } };\n');
writeFileSync(join(dir, "stub-mail.mjs"), 'export const sendNewsletterMail = async () => { throw new Error("stub mail must never send"); };\n');

process.env.BETTER_AUTH_URL = "https://intcp.online";
process.env.INTCP_ADMIN_EMAILS = "boss@example.com";
process.env.BETTER_AUTH_SECRET = "harness-secret";
delete process.env.NEWSLETTER_ENABLED;
const { isNewsletterEnabled, assertNewsletterEnabled, requireAdmin, originMismatch, AdminActionError } =
  await import(pathToFileURL(join(dir, "admin.mjs")).href);
let failures = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  -- " + d : ""}`); if (!ok) failures++; };
const req = (headers = {}) => new Request("https://intcp.online/api/admin/newsletter", { headers });

for (const [label, val] of [["unset", undefined], ["empty", ""], ["false", "false"], ["garbage", "yes"], ["1", "1"]]) {
  if (val === undefined) delete process.env.NEWSLETTER_ENABLED; else process.env.NEWSLETTER_ENABLED = val;
  let threw = null;
  try { assertNewsletterEnabled(); } catch (e) { threw = e; }
  check(`newsletter locked: ${label} -> 403 feature_disabled`,
    isNewsletterEnabled() === false && threw instanceof AdminActionError && threw.status === 403 && threw.message === "feature_disabled");
}
process.env.NEWSLETTER_ENABLED = " true ";
check("newsletter explicit ' true ' opt-in enables (trim+case)", isNewsletterEnabled() === true);
delete process.env.NEWSLETTER_ENABLED;

globalThis.__mockSession = null;
let r = await requireAdmin(req());
check("requireAdmin guest -> 401 unauthenticated", r.admin === null && r.status === 401 && r.error === "unauthenticated");
globalThis.__mockSession = { user: { id: "u1", email: "random@example.com", name: "R" } };
r = await requireAdmin(req());
check("requireAdmin non-admin -> 403 forbidden", r.admin === null && r.status === 403 && r.error === "forbidden");
globalThis.__mockSession = { user: { id: "u2", email: "Boss@Example.com", name: "B" } };
r = await requireAdmin(req());
check("requireAdmin allowlisted admin (case-insensitive) -> admin", r.admin?.email === "boss@example.com" && r.admin?.id === "u2");
process.env.INTCP_ADMIN_EMAILS = "";
r = await requireAdmin(req());
check("requireAdmin with INTCP_ADMIN_EMAILS unset -> 403 for everyone (fail closed)", r.admin === null && r.status === 403);
process.env.INTCP_ADMIN_EMAILS = "boss@example.com";

check("origin canonical -> no mismatch", originMismatch(req({ origin: "https://intcp.online" })) === false);
check("origin forged evil -> mismatch", originMismatch(req({ origin: "https://evil.example" })) === true);
check("origin forged + spoofed forwarded-host -> still mismatch", originMismatch(req({ origin: "https://evil.example", "x-forwarded-host": "evil.example" })) === true);
check("origin opaque 'null' -> mismatch", originMismatch(req({ origin: "null" })) === true);
check("origin absent -> not rejected here (non-browser; auth gating applies)", originMismatch(req()) === false);
delete process.env.BETTER_AUTH_URL;
check("canonical missing + origin present -> mismatch (fail closed)", originMismatch(req({ origin: "https://intcp.online" })) === true);

rmSync(dir, { recursive: true, force: true });
console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
