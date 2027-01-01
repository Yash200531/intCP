import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { PLAYGROUND_ENTRY_COOKIE } from "./playground-entry-path";

/**
 * Signed /playground entry pass (server-only; it uses node:crypto and
 * BETTER_AUTH_SECRET, so never import it from a client component).
 *
 * Not a referrer check: Referer is stripped on many navigations and
 * trivially forgeable. Instead app/yours/playground-entry validates
 * the Better Auth login session server-side, then mints this token
 * into an httpOnly cookie scoped to Path=/playground:
 *
 *   base64url(JSON payload) "." base64url(HMAC-SHA256(payload))
 *
 * The payload binds purpose + userId + SHA-256(sessionId) + iat/exp,
 * HMAC-signed with BETTER_AUTH_SECRET from the server env (the same
 * secret lib/auth.ts relies on). The raw session id is never stored
 * in the cookie.
 *
 * Cross-profile safety: the URL carries nothing secret. A profile
 * passes only with its own session and its own pass — a token copied
 * to another profile (different session/user) fails the binding, an
 * edited token fails the signature, and logout/reset revoke the
 * session, failing the binding on the next load.
 *
 * TTL mirrors the login session (session.expiresIn = 7 days in
 * lib/auth.ts) so refresh keeps working; afterwards the user simply
 * re-enters from /yours. Fails closed when no secret is configured.
 */
export { PLAYGROUND_ENTRY_COOKIE };
export const PLAYGROUND_ENTRY_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
/** Nav pass lifetime: covers the entry redirect -> /playground/enter hop
 *  (and a slow phone on that single hop), nothing more. */
export const PLAYGROUND_NAV_MAX_AGE_SECONDS = 120;

const PURPOSE = "playground-entry";
const NAV_PURPOSE = "playground-nav";

function entrySecret(): string | null {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  return secret ? secret : null;
}

function sessionBinding(sessionId: string): string {
  return createHash("sha256")
    .update("playground-entry-session:" + sessionId)
    .digest("hex");
}

type EntryPayload = {
  p: string;
  u: string;
  s: string;
  iat: number;
  exp: number;
};

/** Mint a pass for (userId, sessionId), or null when signing is impossible. */
export function signPlaygroundEntry(
  userId: string,
  sessionId: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): string | null {
  const secret = entrySecret();
  if (!secret || !userId || !sessionId) return null;
  const payload: EntryPayload = {
    p: PURPOSE,
    u: userId,
    s: sessionBinding(sessionId),
    iat: nowSeconds,
    exp: nowSeconds + PLAYGROUND_ENTRY_MAX_AGE_SECONDS,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", secret).update(body).digest("base64url");
  return body + "." + signature;
}

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Verify a pass against the caller's current login session. Any
 * malformation, signature mismatch, wrong purpose, expiry, or
 * user/session mismatch reads as invalid (caller shows 419).
 */
export function verifyPlaygroundEntry(
  token: string | undefined | null,
  userId: string,
  sessionId: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): boolean {
  const secret = entrySecret();
  if (!secret || !token || !userId || !sessionId) return false;
  const dot = token.indexOf(".");
  if (dot <= 0 || dot !== token.lastIndexOf(".")) return false;
  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!body || !signature) return false;

  const expected = createHmac("sha256", secret).update(body).digest();
  let given: Buffer;
  try {
    given = Buffer.from(signature, "base64url");
  } catch {
    return false;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;

  let payload: EntryPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as EntryPayload;
  } catch {
    return false;
  }
  if (!payload || typeof payload !== "object") return false;
  if (payload.p !== PURPOSE) return false;
  if (typeof payload.exp !== "number" || payload.exp <= nowSeconds) return false;
  if (typeof payload.u !== "string" || typeof payload.s !== "string") return false;
  if (!sameText(payload.u, userId)) return false;
  if (!sameText(payload.s, sessionBinding(sessionId))) return false;
  return true;
}

type NavPayload = {
  p: string;
  u: string;
  s: string;
  iat: number;
  exp: number;
  j: string;
};

/**
 * Mint the short-lived navigation pass for (userId, sessionId), or
 * null when signing is impossible. Same HMAC format and binding as
 * the entry pass, plus a random jti and a 120s expiry.
 */
export function signPlaygroundNav(
  userId: string,
  sessionId: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): string | null {
  const secret = entrySecret();
  if (!secret || !userId || !sessionId) return null;
  const payload: NavPayload = {
    p: NAV_PURPOSE,
    u: userId,
    s: sessionBinding(sessionId),
    iat: nowSeconds,
    exp: nowSeconds + PLAYGROUND_NAV_MAX_AGE_SECONDS,
    j: randomUUID(),
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", secret).update(body).digest("base64url");
  return body + "." + signature;
}

/**
 * Verify a nav pass against the caller's current login session.
 * Any malformation, signature mismatch, wrong purpose, expiry
 * (120s), or user/session mismatch reads as invalid.
 */
export function verifyPlaygroundNav(
  token: string | undefined | null,
  userId: string,
  sessionId: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): boolean {
  const secret = entrySecret();
  if (!secret || !token || !userId || !sessionId) return false;
  const dot = token.indexOf(".");
  if (dot <= 0 || dot !== token.lastIndexOf(".")) return false;
  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!body || !signature) return false;

  const expected = createHmac("sha256", secret).update(body).digest();
  let given: Buffer;
  try {
    given = Buffer.from(signature, "base64url");
  } catch {
    return false;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;

  let payload: NavPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as NavPayload;
  } catch {
    return false;
  }
  if (!payload || typeof payload !== "object") return false;
  if (payload.p !== NAV_PURPOSE) return false;
  if (typeof payload.exp !== "number" || payload.exp <= nowSeconds) return false;
  if (typeof payload.u !== "string" || typeof payload.s !== "string") return false;
  if (typeof payload.j !== "string" || !payload.j) return false;
  if (!sameText(payload.u, userId)) return false;
  if (!sameText(payload.s, sessionBinding(sessionId))) return false;
  return true;
}
