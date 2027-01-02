// C3 runtime probe: INSTALLED better-auth (repo node_modules) actual
// IP behavior in an isolated in-memory instance. No production DB or
// records are touched. NODE_ENV=production is set before importing so
// Better Auth's dev/test localhost fallback cannot mask missing-IP
// behavior (getIP() returns 127.0.0.1 in dev/test when unresolvable).
process.env.NODE_ENV = "production";

const { betterAuth } = await import("better-auth");
const { memoryAdapter } = await import("better-auth/adapters/memory");

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -- " + detail : ""}`);
  if (!ok) failures += 1;
}

function freshAuth(db) {
  return betterAuth({
    database: memoryAdapter(db),
    secret: "c3-runtime-test-secret-not-for-production-0123456789",
    baseURL: "http://localhost:3000",
    emailAndPassword: { enabled: true, requireEmailVerification: false, minPasswordLength: 12 },
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip"],
        ipv6Subnet: 64,
        trustedProxies: ["127.0.0.1", "::1"],
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      storage: "memory",
      customRules: { "/sign-in/email": { window: 60, max: 3 } },
    },
  });
}

const PW = "CorrectHorseBattery42";
let seq = 0;
async function signUp(auth, db, headers) {
  seq += 1;
  const before = db.session.length;
  const res = await auth.handler(
    new Request("http://localhost:3000/api/auth/sign-up/email", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify({ email: `c3user${seq}@example.com`, password: PW, name: `C3 User ${seq}` }),
    }),
  );
  const row = db.session.length > before ? db.session[db.session.length - 1] : null;
  return { status: res.status, ip: row ? (row.ipAddress ?? null) : "(no session row)" };
}

async function signInStatus(auth, headers, email = "ghost@example.com") {
  const res = await auth.handler(
    new Request("http://localhost:3000/api/auth/sign-in/email", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify({ email, password: "WrongPassword123" }),
    }),
  );
  return res.status;
}

// --- session ipAddress storage (what Better Auth persists raw) ---
{
  const db = { user: [], session: [], account: [], verification: [] };
  const auth = freshAuth(db);
  const v4 = await signUp(auth, db, { "cf-connecting-ip": "203.0.113.7" });
  check("BA session IP: valid IPv4 stored as-is", v4.ip === "203.0.113.7", `status=${v4.status} ip=${v4.ip}`);
  const mapped = await signUp(auth, db, { "cf-connecting-ip": "::ffff:192.0.2.9" });
  check("BA session IP: IPv4-mapped IPv6 stored as IPv4", mapped.ip === "192.0.2.9", `status=${mapped.status} ip=${mapped.ip}`);
  const v6 = await signUp(auth, db, { "cf-connecting-ip": "2001:db8:0:0:ffff::99" });
  check("BA session IP: IPv6 stored as /64 network (expanded)", v6.ip === "2001:0db8:0000:0000:0000:0000:0000:0000", `status=${v6.status} ip=${v6.ip}`);
  const absent = (v) => v === null || v === "" || v === undefined;
  const none = await signUp(auth, db, {});
  check("BA session IP: missing CF header stored absent (null/empty in adapter)", absent(none.ip), `status=${none.status} ip=${JSON.stringify(none.ip)}`);
  const xffOnly = await signUp(auth, db, { "x-forwarded-for": "198.51.100.9", "x-real-ip": "192.0.2.44" });
  check("BA session IP: XFF/X-Real-IP only -> absent (no spoofable fallback)", absent(xffOnly.ip), `status=${xffOnly.status} ip=${JSON.stringify(xffOnly.ip)}`);
  const garbage = await signUp(auth, db, { "cf-connecting-ip": "not-an-ip" });
  check("BA session IP: garbage CF -> absent", absent(garbage.ip), `status=${garbage.status} ip=${JSON.stringify(garbage.ip)}`);
  const loopDb = { user: [], session: [], account: [], verification: [] };
  const loop = await signUp(freshAuth(loopDb), loopDb, { "cf-connecting-ip": "127.0.0.1" });
  // Evidence form: the three missing-IP sign-ups above already exhaust
  // the shared no-trusted-ip sign-up bucket (3/60s default special rule,
  // memory storage is process-global). A loopback CF value stripped as
  // a trusted proxy lands in that same exhausted bucket -> 429 and no
  // session row; a fresh 127.0.0.1 bucket would have returned 200.
  check("BA loopback CF pools into missing-IP bucket (429, no session - stripped as trusted proxy)", loop.status === 429 && loop.ip === "(no session row)", `status=${loop.status} ip=${JSON.stringify(loop.ip)}`);
  const comma = await signUp(auth, db, { "cf-connecting-ip": "203.0.113.7, 198.51.100.9" });
  console.log(`INFO  BA comma-list CF session ip observed: ${comma.ip} (status=${comma.status})`);
  check("BA comma-list CF resolves to rightmost value (custom guards pool it as missing instead - stricter; CF sends a single value)", comma.ip === "198.51.100.9", `ip=${comma.ip}`);
  const dupDb = { user: [], session: [], account: [], verification: [] };
  const dupAuth = freshAuth(dupDb);
  seq += 1;
  const hdrs = new Headers({ "content-type": "application/json" });
  hdrs.append("cf-connecting-ip", "203.0.113.7");
  hdrs.append("cf-connecting-ip", "198.51.100.9");
  const before = dupDb.session.length;
  const dupRes = await dupAuth.handler(
    new Request("http://localhost:3000/api/auth/sign-up/email", {
      method: "POST", headers: hdrs,
      body: JSON.stringify({ email: `c3dup${seq}@example.com`, password: PW, name: "Dup" }),
    }),
  );
  const dupRow = dupDb.session.length > before ? dupDb.session[dupDb.session.length - 1] : null;
  console.log(`INFO  BA duplicate CF headers session ip observed: ${dupRow ? dupRow.ipAddress : "(no session)"} (status=${dupRes.status})`);
  check("BA duplicate CF headers resolve to rightmost value (same divergence note as comma-list)", dupRow?.ipAddress === "198.51.100.9", `ip=${dupRow?.ipAddress}`);
}

// --- missing-IP and bucket rate limiting (sign-in max 3/60s) ---
{
  const db = { user: [], session: [], account: [], verification: [] };
  const auth = freshAuth(db);
  const A = { "cf-connecting-ip": "198.51.100.9" };
  const s = [];
  for (let i = 0; i < 4; i++) s.push(await signInStatus(auth, A));
  check("BA rate limit: 4th sign-in from same IPv4 -> 429", s[3] === 429 && s.slice(0, 3).every((x) => x !== 429), `statuses=${s.join(",")}`);
  const other = await signInStatus(auth, { "cf-connecting-ip": "198.51.100.10" });
  check("BA rate limit: different IPv4 gets its own bucket", other !== 429, `status=${other}`);
  const m = [];
  for (let i = 0; i < 4; i++) m.push(await signInStatus(auth, {}));
  check("BA rate limit: missing IP pools into shared bucket -> 4th is 429", m[3] === 429, `statuses=${m.join(",")}`);
  const x = [];
  for (let i = 0; i < 2; i++) x.push(await signInStatus(auth, { "x-forwarded-for": "203.0.113.1" }));
  const xThird = await signInStatus(auth, { "x-forwarded-for": "203.0.113.2" });
  check("BA rate limit: XFF-only shares the missing-IP bucket (fallback ignored)", xThird === 429, `statuses=${x.join(",")},${xThird}`);
}
{
  const db = { user: [], session: [], account: [], verification: [] };
  const auth = freshAuth(db);
  const t = [];
  t.push(await signInStatus(auth, { "cf-connecting-ip": "2001:db8::1" }));
  t.push(await signInStatus(auth, { "cf-connecting-ip": "2001:db8:0:0:ffff::99" }));
  t.push(await signInStatus(auth, { "cf-connecting-ip": "2001:DB8:0:0:1::2" }));
  t.push(await signInStatus(auth, { "cf-connecting-ip": "2001:db8::dead" }));
  check("BA rate limit: same-/64 IPv6 spellings share one bucket -> 4th is 429", t[3] === 429, `statuses=${t.join(",")}`);
  const outside = await signInStatus(auth, { "cf-connecting-ip": "2001:db9::1" });
  check("BA rate limit: different /64 not limited", outside !== 429, `status=${outside}`);
}

console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
