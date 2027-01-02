import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { dbPool } from "./db";
import {
  extractClientIp,
  hashRateLimitIp,
  legacyExtractClientIp,
  legacyHashIp,
} from "./client-ip";

/**
 * Cross-browser "verification finished" detection (server-only).
 *
 * The problem: after signup the signup browser holds NO session
 * (requireEmailVerification in lib/auth.ts), so VerifyEmailAutoRedirect
 * could never notice that the user verified in another browser/device.
 *
 * Design (deliberately NOT a naive ?email= status lookup, which would
 * leak account existence/verified state to anyone):
 * - Issue (right after a successful signup, same browser): returns a
 *   signed HMAC poll token ONLY when the account exists, is still
 *   unverified, and was created <24h ago. Every other case (unknown
 *   email, already verified, older account, rate-limited, DB error,
 *   no secret) gets an indistinguishable FAKE token: identical payload
 *   shape/values, but signed in a separate HMAC domain. Decoding a
 *   fake token reveals nothing (payload purpose string is the same).
 * - Status(token): verifies the signature. Fake/invalid/tampered/
 *   expired tokens always read generic {verified:false} to the caller.
 *   A real token checks the DB `emailVerified` flag for its email.
 * - The token lives only in sessionStorage on the signup tab, never
 *   in a URL, and only ever answers "verified yet?" for that one
 *   address - it cannot sign anyone in or change anything.
 * - Both endpoints are rate-limited via the existing authRateAttempt
 *   table with salted hashed IPs (lib/client-ip.ts), same pattern as
 *   lib/auth-guard.ts. The raw token is never stored; only its SHA-256
 *   hash is used as the status rate-limit identifier.
 */

const PURPOSE = "verify-poll";
const REAL_DOMAIN = "intcp:verify-poll:v1";
const FAKE_DOMAIN = "intcp:verify-poll-fake:v1";
const TOKEN_TTL_SECONDS = 60 * 60 * 24;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function pollSecret(): string | null {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  return secret ? secret : null;
}

function normalizeEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase().slice(0, 254) : "";
}

function isValidEmail(value: string): boolean {
  return value.length <= 254 && EMAIL_PATTERN.test(value);
}

type PollPayload = {
  p: string;
  e: string;
  iat: number;
  exp: number;
};

function signBody(domain: string, secret: string, body: string): Buffer {
  return createHmac("sha256", secret).update(domain + ":" + body).digest();
}

function mintToken(email: string, real: boolean, nowSeconds = Math.floor(Date.now() / 1000)): string | null {
  const secret = pollSecret();
  if (!secret) return null;
  const payload: PollPayload = {
    p: PURPOSE,
    e: email || "anon@invalid",
    iat: nowSeconds,
    exp: nowSeconds + TOKEN_TTL_SECONDS,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signBody(real ? REAL_DOMAIN : FAKE_DOMAIN, secret, body).toString("base64url");
  return body + "." + signature;
}

function signatureMatches(givenB64: string, expected: Buffer): boolean {
  let given: Buffer;
  try {
    given = Buffer.from(givenB64, "base64url");
  } catch {
    return false;
  }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** "real" | "fake" | null (invalid / tampered / wrong shape). */
function classifyToken(token: string): "real" | "fake" | null {
  const secret = pollSecret();
  if (!secret || !token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0 || dot !== token.lastIndexOf(".")) return null;
  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!body || !signature) return null;
  if (signatureMatches(signature, signBody(REAL_DOMAIN, secret, body))) return "real";
  if (signatureMatches(signature, signBody(FAKE_DOMAIN, secret, body))) return "fake";
  return null;
}

function parsePayload(body: string): PollPayload | null {
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as PollPayload;
    if (!payload || typeof payload !== "object") return null;
    if (payload.p !== PURPOSE) return null;
    if (typeof payload.e !== "string" || !isValidEmail(payload.e)) return null;
    if (typeof payload.exp !== "number" || typeof payload.iat !== "number") return null;
    return payload;
  } catch {
    return null;
  }
}

// --- Rate limiting on the existing authRateAttempt table ---------------

let ensurePromise: Promise<void> | null = null;

function ensureRateTable(): Promise<void> {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      await dbPool.query(
        "create table if not exists \"authRateAttempt\" (\"id\" text not null primary key, \"purpose\" text not null, \"identifier\" text not null, \"ipHash\" text not null, \"createdAt\" timestamptz default CURRENT_TIMESTAMP not null)",
      );
      await dbPool.query(
        "create index if not exists \"authRateAttempt_purpose_identifier_created_idx\" on \"authRateAttempt\" (\"purpose\", \"identifier\", \"createdAt\")",
      );
      await dbPool.query(
        "create index if not exists \"authRateAttempt_purpose_ipHash_created_idx\" on \"authRateAttempt\" (\"purpose\", \"ipHash\", \"createdAt\")",
      );
    })().catch((error) => {
      ensurePromise = null;
      throw error;
    });
  }
  return ensurePromise;
}

async function recordAndCheck(
  purpose: string,
  identifier: string,
  ipHash: string,
  // Dual-read transition: pre-R2 rows stored the legacy hash; the
  // per-IP count matches either, writes stay on the new rate hash.
  legacyIpHash: string,
  windowSeconds: number,
  maxPerIdentifier: number,
  maxPerIp: number,
): Promise<boolean> {
  try {
    await ensureRateTable();
    const byId = await dbPool.query(
      "select count(*)::int as count from \"authRateAttempt\" where purpose = $1 and identifier = $2 and \"createdAt\" > now() - make_interval(secs => $3)",
      [purpose, identifier, windowSeconds],
    );
    const byIp = await dbPool.query(
      "select count(*)::int as count from \"authRateAttempt\" where purpose = $1 and \"ipHash\" = ANY($2::text[]) and \"createdAt\" > now() - make_interval(secs => $3)",
      [purpose, [ipHash, legacyIpHash], windowSeconds],
    );
    const allowed =
      Number(byId.rows[0]?.count ?? 0) < maxPerIdentifier &&
      Number(byIp.rows[0]?.count ?? 0) < maxPerIp;
    // Record every attempt (including blocked ones) so hammering keeps
    // the window full - same rule as lib/auth-guard.ts.
    await dbPool.query(
      "insert into \"authRateAttempt\" (id, purpose, identifier, \"ipHash\") values ($1, $2, $3, $4)",
      [randomUUID(), purpose, identifier, ipHash],
    );
    return allowed;
  } catch {
    console.error("[intcp-verify-poll] rate check failed; failing closed");
    return false;
  }
}

// --- Issue / status ------------------------------------------------------

/**
 * Issue a poll token for a just-signed-up address. Real only for an
 * existing unverified account created <24h ago; indistinguishable fake
 * otherwise (and when rate-limited or the lookup fails). The response
 * shape never changes, so this cannot enumerate accounts.
 */
export async function issueVerifyPollToken(request: Request, emailInput: unknown): Promise<string | null> {
  const email = normalizeEmail(emailInput);
  const ipHash = hashRateLimitIp(extractClientIp(request));
  const legacyIpHash = legacyHashIp(legacyExtractClientIp(request));
  const allowed = await recordAndCheck(
    "verify-poll-issue",
    email || "invalid",
    ipHash,
    legacyIpHash,
    60 * 60,
    3,
    10,
  );
  if (!allowed || !isValidEmail(email)) {
    return mintToken(email, false);
  }
  try {
    const found = await dbPool.query(
      "select \"emailVerified\", \"createdAt\" from \"user\" where lower(email) = $1 limit 1",
      [email],
    );
    const row = found.rows[0] as { emailVerified?: boolean; createdAt?: string | Date } | undefined;
    if (row && row.emailVerified !== true) {
      const createdMs = new Date(row.createdAt as string).getTime();
      const ageMs = Date.now() - createdMs;
      if (Number.isFinite(ageMs) && ageMs >= 0 && ageMs < TOKEN_TTL_SECONDS * 1000) {
        return mintToken(email, true);
      }
    }
    return mintToken(email, false);
  } catch {
    console.error("[intcp-verify-poll] issue lookup failed");
    return mintToken(email, false);
  }
}

/**
 * Answer only "is this token's address verified yet?". Real, unexpired
 * tokens check the DB; fake/tampered/expired/malformed tokens and any
 * error all read false. Never throws. Callers always return the same
 * {verified: boolean} shape.
 */
export async function verifyPollStatus(request: Request, tokenInput: unknown): Promise<boolean> {
  const token = typeof tokenInput === "string" ? tokenInput.trim() : "";
  if (!token || token.length > 2000) return false;
  const ipHash = hashRateLimitIp(extractClientIp(request));
  const legacyIpHash = legacyHashIp(legacyExtractClientIp(request));
  const tokenHash = createHash("sha256").update("verify-poll-status:" + token).digest("hex");
  // Polling runs every 4s in a legit tab, so this ceiling is generous
  // (10 min per token identifier) while still bounding DB probes.
  const allowed = await recordAndCheck(
    "verify-poll-status",
    tokenHash,
    ipHash,
    legacyIpHash,
    60 * 10,
    600,
    2000,
  );
  if (!allowed) return false;

  if (classifyToken(token) !== "real") return false;
  const dot = token.indexOf(".");
  const payload = parsePayload(token.slice(0, dot));
  if (!payload) return false;
  if (payload.exp <= Math.floor(Date.now() / 1000)) return false;
  try {
    const found = await dbPool.query(
      "select \"emailVerified\" from \"user\" where lower(email) = $1 limit 1",
      [payload.e],
    );
    const row = found.rows[0] as { emailVerified?: boolean } | undefined;
    return row?.emailVerified === true;
  } catch {
    console.error("[intcp-verify-poll] status lookup failed");
    return false;
  }
}
