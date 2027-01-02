// Trusted client-IP regression harness (R2 corrections C2/C6, local only).
//
// Runs the REAL lib/client-ip.ts (transpiled in-memory with the repo's
// typescript) against forged / garbage / absent header cases plus the
// C2 normalization contract. No DB, no network, no env secrets
// (hashes run with an empty salt here, so only bucket equality is
// asserted, never printed hash values).
//
// Expected policy (lib/client-ip.ts):
//   - cf-connecting-ip ONLY, format-validated via node:net isIP.
//   - x-forwarded-for / x-real-ip are never read.
//   - Missing or invalid cf-connecting-ip => null, NO fallthrough.
//   - Scoped IPv6 zone identifiers (fe80::1%eth0, fe80::1%25eth0)
//     are rejected: node:net isIP accepts them, so '%' is refused
//     explicitly in extract and canonical paths (bare fe80::1 stays valid).
//   - extractClientIp returns the canonical FULL address: equivalent
//     IPv6 spellings converge (expanded lowercase), IPv4-mapped IPv6
//     converges to plain IPv4.
//   - Rate-limit identity (hashRateLimitIp / rateLimitClientIp) is
//     the Better Auth bucket: IPv4 as-is, IPv6 collapsed to /64,
//     exact loopback literals pooled as missing; audit identity
//     (hashIp) keeps the full canonical address. Null pools as
//     "unknown" in both domains (fail-closed, never a bypass).
//
// NOTE: a format-valid forged cf-connecting-ip still passes here by
// design - format validation is not peer authentication. Peer trust
// comes from the tunnel/CF-only origin boundary (R2 Phase 3). This
// harness proves header handling, not network position.
//
// Usage: node scripts/client-ip-regression.mjs   (exit 1 on any FAIL)

import { createRequire } from "node:module";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const ts = require("typescript");

const clientIpSource = readFileSync(join(repoRoot, "lib/client-ip.ts"), "utf8");
const authSource = readFileSync(join(repoRoot, "lib/auth.ts"), "utf8");
const guardSource = readFileSync(join(repoRoot, "lib/auth-guard.ts"), "utf8");
const mailSource = readFileSync(join(repoRoot, "lib/mail.ts"), "utf8");
const verifySource = readFileSync(join(repoRoot, "lib/verify-poll.ts"), "utf8");

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -- " + detail : ""}`);
  if (!ok) failures += 1;
}

// --- static guards: no spoofable fallback may creep back in ---
check(
  "static: client-ip.ts never reads x-forwarded-for",
  !clientIpSource.includes('headers.get("x-forwarded-for")') &&
    !clientIpSource.includes("headers.get('x-forwarded-for')"),
);
check(
  "static: client-ip.ts never reads x-real-ip",
  !clientIpSource.includes('headers.get("x-real-ip")') &&
    !clientIpSource.includes("headers.get('x-real-ip')"),
);
const baLine = authSource.match(/ipAddressHeaders:\s*\[([^\]]*)\]/);
check(
  "static: Better Auth ipAddressHeaders is cf-connecting-ip only",
  Boolean(baLine) && baLine[1].trim() === '"cf-connecting-ip"',
  baLine ? `found [${baLine[1].trim()}]` : "no ipAddressHeaders found",
);
check(
  "static: Better Auth ipv6Subnet pinned to 64 (aligned rate bucket)",
  /ipv6Subnet:\s*64/.test(authSource),
);
check(
  "static: auth-guard rate identity uses hashRateLimitIp, audit uses hashIp",
  guardSource.includes("ipHash: hashRateLimitIp(extractClientIp(request))") &&
    guardSource.includes("auditIpHash: hashIp(extractClientIp(request))") &&
    guardSource.includes("info.auditIpHash"),
);
check(
  "static: mail guard uses hashRateLimitIp + legacy dual-read (no audit hash)",
  mailSource.includes("hashRateLimitIp(extractClientIp(mail.request))") &&
    mailSource.includes("legacyHashIp(legacyExtractClientIp(mail.request))") &&
    mailSource.includes("ANY($1::text[])"),
);
check(
  "static: verify-poll uses hashRateLimitIp + legacy dual-read (no audit hash)",
  verifySource.includes("hashRateLimitIp(extractClientIp(request))") &&
    verifySource.includes("legacyHashIp(legacyExtractClientIp(request))") &&
    verifySource.includes("ANY($2::text[])"),
);
check(
  "static: auth-guard wires legacyIpHash and verifyFailures uses audit+legacy (never rate)",
  guardSource.includes("legacyIpHash: legacyHashIp(legacyExtractClientIp(request))") &&
    guardSource.includes("info.auditIpHash, info.legacyIpHash"),
);

// --- load the real extractor ---
const { outputText } = ts.transpileModule(clientIpSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const tmpFile = join(tmpdir(), `client-ip-under-test-${process.pid}.mjs`);
writeFileSync(tmpFile, outputText);
let extractClientIp, hashIp, hashRateLimitIp, canonicalClientIp, rateLimitClientIp, legacyExtractClientIp, legacyHashIp;
try {
  ({ extractClientIp, hashIp, hashRateLimitIp, canonicalClientIp, rateLimitClientIp, legacyExtractClientIp, legacyHashIp } =
    await import(pathToFileURL(tmpFile).href));
} finally {
  unlinkSync(tmpFile);
}

const req = (headers) => new Request("http://localhost/", { headers });
const ext = (v) => extractClientIp(req({ "cf-connecting-ip": v }));
const FORGED_XFF = "198.51.100.9";
const FORGED_REAL = "192.0.2.44";
const EXP1 = "2001:0db8:0000:0000:0000:0000:0000:0001";

const cases = [
  ["valid cf IPv4", { "cf-connecting-ip": "203.0.113.7" }, "203.0.113.7"],
  ["valid cf wins over forged XFF + X-Real-IP", { "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": FORGED_XFF, "x-real-ip": FORGED_REAL }, "203.0.113.7"],
  ["no cf, forged XFF only -> null", { "x-forwarded-for": FORGED_XFF }, null],
  ["no cf, forged X-Real-IP only -> null", { "x-real-ip": FORGED_REAL }, null],
  ["no cf, forged XFF+X-Real-IP -> null", { "x-forwarded-for": FORGED_XFF, "x-real-ip": FORGED_REAL }, null],
  ["garbage cf + valid XFF -> null (no fallthrough)", { "cf-connecting-ip": "not-an-ip", "x-forwarded-for": FORGED_XFF }, null],
  ["garbage cf + valid X-Real-IP -> null (no fallthrough)", { "cf-connecting-ip": "not-an-ip", "x-real-ip": FORGED_REAL }, null],
  ["garbage cf alone -> null", { "cf-connecting-ip": "not-an-ip" }, null],
  ["invalid IPv4 octet + XFF -> null", { "cf-connecting-ip": "999.1.1.1", "x-forwarded-for": FORGED_XFF }, null],
  ["partial IPv4 -> null", { "cf-connecting-ip": "1.2.3" }, null],
  ["cf comma list -> null", { "cf-connecting-ip": "203.0.113.7, 198.51.100.9" }, null],
  ["cf with port -> null", { "cf-connecting-ip": "203.0.113.7:8443" }, null],
  ["no headers -> null", {}, null],
  ["valid cf IPv6 canonical expanded", { "cf-connecting-ip": "2001:DB8::1" }, EXP1],
  ["valid cf IPv6 loopback canonical + forged XFF ignored", { "cf-connecting-ip": "::1", "x-forwarded-for": FORGED_XFF }, "0000:0000:0000:0000:0000:0000:0000:0001"],
  ["bracketed IPv6 cf unwrapped + canonical", { "cf-connecting-ip": "[2001:db8::2]" }, "2001:0db8:0000:0000:0000:0000:0000:0002"],
  ["scoped IPv6 zone id -> null (node isIP accepts these; rejected explicitly)", { "cf-connecting-ip": "fe80::1%eth0" }, null],
  ["scoped IPv6 zone id %25-encoded -> null", { "cf-connecting-ip": "fe80::1%25eth0" }, null],
  ["bracketed scoped IPv6 zone id -> null", { "cf-connecting-ip": "[fe80::1%25eth0]" }, null],
  ["scoped zone id on a global IPv6 -> null", { "cf-connecting-ip": "2001:db8::1%eth0" }, null],
  ["invalid IPv6 -> null", { "cf-connecting-ip": "2001:::db8" }, null],
];

for (const [name, headers, expected] of cases) {
  const got = extractClientIp(req(headers));
  check(name, got === expected, `expected=${String(expected)} got=${String(got)}`);
}

check("null request -> null", extractClientIp(null) === null);
check("undefined request -> null", extractClientIp() === null);
check(
  "hashIp(null) is the shared unknown bucket",
  hashIp(null) === hashIp(extractClientIp(req({}))) && hashIp(null) !== hashIp("203.0.113.7"),
);

// --- C2 normalization: equivalent representations converge ---
check(
  "C2 equivalent IPv6 spellings converge (compressed/expanded/case/zeros)",
  ext("2001:DB8::1") === EXP1 &&
    ext("2001:0db8:0000:0000:0000:0000:0000:0001") === EXP1 &&
    ext("2001:db8:0:0:0:0:0:1") === EXP1 &&
    hashIp(ext("2001:DB8::1")) === hashIp(ext("2001:db8:0:0:0:0:0:1")),
);
check(
  "C2 IPv4-mapped IPv6 converges to IPv4 (dotted, hex-group, expanded forms)",
  ext("::ffff:192.0.2.1") === "192.0.2.1" &&
    ext("::ffff:c000:201") === "192.0.2.1" &&
    ext("0:0:0:0:0:ffff:192.0.2.1") === "192.0.2.1" &&
    hashIp("::ffff:192.0.2.1") === hashIp("192.0.2.1"),
);
check(
  "C2 dotted-tail IPv6 expands to hex groups (not an IPv4-mapped form)",
  ext("::ffff:808:127.0.0.1") === "0000:0000:0000:0000:ffff:0808:7f00:0001",
  `got=${ext("::ffff:808:127.0.0.1")}`,
);
check(
  "C2 /64 rate bucket: same-/64 different hosts share one rate identity",
  hashRateLimitIp(ext("2001:db8::1")) === hashRateLimitIp(ext("2001:db8:0:0:ffff::99")),
);
check(
  "C2 /64 rate bucket: different /64 differs",
  hashRateLimitIp(ext("2001:db8::1")) !== hashRateLimitIp(ext("2001:db8:1::1")),
);
check(
  "C2 audit identity distinguishes hosts inside one /64",
  hashIp(ext("2001:db8::1")) !== hashIp(ext("2001:db8:0:0:ffff::99")),
);
check(
  "C2 rate bucket string matches Better Auth /64 expanded form",
  rateLimitClientIp("2001:db8::1") === "2001:0db8:0000:0000:0000:0000:0000:0000" &&
    rateLimitClientIp("2001:DB8::ffff") === "2001:0db8:0000:0000:0000:0000:0000:0000",
  `got=${rateLimitClientIp("2001:db8::1")}`,
);
check(
  "C2 rate bucket: mapped converges to the IPv4 bucket",
  rateLimitClientIp(ext("::ffff:192.0.2.1")) === "192.0.2.1" &&
    hashRateLimitIp(ext("::ffff:192.0.2.1")) === hashRateLimitIp("192.0.2.1"),
);
check(
  "C2 rate bucket: exact loopback literals pool as missing (BA trusted-proxy parity)",
  rateLimitClientIp(ext("127.0.0.1")) === null &&
    rateLimitClientIp(ext("::1")) === null &&
    hashRateLimitIp(ext("::1")) === hashRateLimitIp(null),
);
check(
  "C2 unknown bucket pooled in both domains, domains separated",
  hashRateLimitIp(null) === hashRateLimitIp(extractClientIp(req({}))) &&
    hashRateLimitIp(null) !== hashIp(null) &&
    hashRateLimitIp("203.0.113.7") !== hashIp("203.0.113.7"),
);
check(
  "zone-id: canonical/rate reject %eth0 and %25 forms, both hashes pool zone as unknown",
  canonicalClientIp("fe80::1%eth0") === null &&
    canonicalClientIp("fe80::1%25eth0") === null &&
    rateLimitClientIp("fe80::1%eth0") === null &&
    hashIp("fe80::1%eth0") === hashIp(null) &&
    hashRateLimitIp("2001:db8::1%25eth0") === hashRateLimitIp(null),
);
check(
  "zone-id: bare link-local fe80::1 (no zone suffix) still canonicalizes",
  ext("fe80::1") === "fe80:0000:0000:0000:0000:0000:0000:0001" &&
    hashIp("fe80::1%eth0") !== hashIp("fe80::1"),
);
check(
  "C2 canonicalClientIp rejects garbage, rateLimitClientIp rejects garbage",
  canonicalClientIp("not-an-ip") === null &&
    canonicalClientIp("203.0.113.7, 198.51.100.9") === null &&
    rateLimitClientIp("999.1.1.1") === null,
);

// --- legacy dual-read extraction (pre-R2 cf branch only) ---
const leg = (headers) => legacyExtractClientIp(req(headers));
check(
  "legacy: XFF/X-Real-IP only requests pool as unknown (no spoofable fallback restored)",
  leg({ "x-forwarded-for": FORGED_XFF }) === null &&
    leg({ "x-real-ip": FORGED_REAL }) === null &&
    legacyHashIp(leg({ "x-forwarded-for": FORGED_XFF })) === legacyHashIp(null),
);
check(
  "legacy: valid cf IPv4 preserved exactly, no canonicalization of mapped forms",
  leg({ "cf-connecting-ip": "203.0.113.7" }) === "203.0.113.7" &&
    leg({ "cf-connecting-ip": "::FFFF:192.0.2.1" }) === "::ffff:192.0.2.1",
);
check(
  "legacy: uncanonical IPv6 spelling lowercased but NOT expanded (old string)",
  leg({ "cf-connecting-ip": "2001:DB8::1" }) === "2001:db8::1" &&
    leg({ "cf-connecting-ip": "2001:DB8::1" }) !== ext("2001:db8::1"),
);
check(
  "legacy: bracketed IPv6 keeps its brackets exactly as the old code did",
  leg({ "cf-connecting-ip": "[2001:DB8::1]" }) === "[2001:db8::1]",
);
check(
  "legacy: scoped zone forms rejected (old regex excludes %), pool unknown",
  leg({ "cf-connecting-ip": "fe80::1%eth0" }) === null &&
    leg({ "cf-connecting-ip": "fe80::1%25eth0" }) === null &&
    legacyHashIp(leg({ "cf-connecting-ip": "fe80::1%eth0" })) === legacyHashIp(null),
);
check(
  "legacy: length boundary as old code - 45 chars kept, 46 pooled unknown",
  leg({ "cf-connecting-ip": "a".repeat(45) }) === "a".repeat(45) &&
    leg({ "cf-connecting-ip": "a".repeat(46) }) === null,
);
check(
  "legacy: comma/garbage cf pools unknown; legacy domain separated from new hashes",
  leg({ "cf-connecting-ip": "203.0.113.7, 198.51.100.9" }) === null &&
    legacyHashIp("203.0.113.7") !== hashRateLimitIp("203.0.113.7") &&
    legacyHashIp("203.0.113.7") !== hashIp("203.0.113.7") &&
    legacyHashIp(null) !== hashRateLimitIp(null),
);

console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
