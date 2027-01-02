import { randomUUID } from "node:crypto";
import { dbPool } from "./db";
import {
  extractClientIp,
  hashIp,
  hashRateLimitIp,
  legacyExtractClientIp,
  legacyHashIp,
} from "./client-ip";
import { ensureAdminTables, isAdminEmail } from "./admin";
import {
  canonicalEmail,
  hasEmailAliasVariant,
  isDisposableEmail,
} from "./disposable-emails";

/**
 * Phase 5 strict hardening guard (server-only).
 *
 * Better Auth's built-in rate limiter keys by IP + path only, so the
 * roadmap's IP+email limits live here, wrapping every /api/auth/*
 * request in app/api/auth/[...all]/route.ts:
 *
 * - sign-in:      5 attempts / 15 min per IP+identifier, 30 / 15 min per IP
 *   (admin sign-ins resolved via INTCP_ADMIN_EMAILS are exempt from
 *   this custom guard and are not recorded in authRateAttempt, so the
 *   owner is never locked out of /admin; Better Auth's built-in burst
 *   rule still applies)
 * - sign-up:      3 attempts / hour per IP+identifier and per IP
 * - reset request / verification resend: 3 / hour per IP+identifier,
 *   answered with the same generic success as a real send (the
 *   Phase 4 mail guard then caps actual mail at 3/day/email)
 * - reset complete / change password: 5 / 15 min per IP
 *
 * Every guarded attempt is recorded (even blocked ones, so hammering
 * keeps the window full). Sign-ups are also scored for multi-account
 * abuse (IP velocity, burst, alias/dot variants, canonical duplicates
 * of an existing account, repeated verification failures): score >= 40
 * writes a pending row to authFlag - the owner-only review queue
 * (scripts/auth-flags.mjs); score >= 90, a disposable domain, or a
 * canonical duplicate blocks the signup. Nothing is silently banned:
 * flags wait for Yash to review/resolve them in the database.
 *
 * Incorrect-password lockout (existing accounts only): consecutive
 * sign-in failures whose response code is INVALID_EMAIL_OR_PASSWORD /
 * INVALID_USERNAME_OR_PASSWORD are counted per account in
 * authLoginFailure (no resettable per-account counter existed before:
 * authRateAttempt is a pre-handler per-IP attempt log and authAuditLog
 * is append-only). A successful sign-in deletes the counter row.
 * Nonexistent emails, non-credential failures (rate limits, unverified)
 * and INTCP_ADMIN_EMAILS accounts never count. On the 5th consecutive
 * failure the account is locked through the existing admin block
 * (adminBlockedUser row with AUTO_LOCK_REASON, sessions revoked) and
 * later sign-ins - even correct ones - are refused with code
 * ACCOUNT_LOCKED (manual admin blocks keep ACCOUNT_BLOCKED); the
 * login flow redirects ACCOUNT_LOCKED responses to the dedicated
 * 423 page at /account-locked, on the locking attempt itself too.
 * Unlock stays admin-side (existing Unblock, which also clears the
 * failure counter). The admin sign-in exemption above is unchanged.
 *
 * Limiter ordering: the sign-in rate blocks run before credential
 * verification, so a tripped limiter used to mask the lockout (the
 * attempt never reached the handler or the failure counter). For an
 * EXISTING non-admin account the IP+identifier block (>=5/15min) no
 * longer stops the handler: the per-account 5-strike lock is the
 * stronger, global bound for that pair (consecutive wrong guesses
 * lock at 5 from any IP, correct passwords reset). The per-IP block
 * (>=30/15min, shared/NAT) still rejects first except for the
 * decisive attempt (failCount >= 4), preserving spray protection
 * across accounts; nonexistent emails always keep the 429 and are
 * never counted. Already-locked accounts are refused by the block
 * check above before any limiter runs.
 *
 * The route wrapper also writes authAuditLog rows (signup/sign-in
 * success+failure, resets, password changes, verification outcomes,
 * sign-out) with the salted IP hash only. Passwords and tokens are
 * never read into the audit path beyond email/username identifiers.
 * Tables are created if missing (same DDL as
 * db/auth-hardening-schema.sql) so applying the SQL is belt-and-braces,
 * not a hard deploy prerequisite. DB failure fails closed (503).
 */

let ensurePromise: Promise<void> | null = null;

export function ensureHardeningTables(): Promise<void> {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      await dbPool.query(
        "create table if not exists \"authRateAttempt\" (\"id\" text not null primary key, \"purpose\" text not null, \"identifier\" text not null, \"ipHash\" text not null, \"createdAt\" timestamptz default CURRENT_TIMESTAMP not null)",
      );
      await dbPool.query(
        "create table if not exists \"authAuditLog\" (\"id\" text not null primary key, \"event\" text not null, \"identifier\" text, \"email\" text, \"ipHash\" text not null, \"userId\" text, \"status\" integer, \"createdAt\" timestamptz default CURRENT_TIMESTAMP not null)",
      );
      await dbPool.query(
        "create table if not exists \"authFlag\" (\"id\" text not null primary key, \"email\" text, \"username\" text, \"ipHash\" text not null, \"score\" integer not null, \"reasons\" text not null, \"status\" text not null default 'pending', \"createdAt\" timestamptz default CURRENT_TIMESTAMP not null, \"reviewedAt\" timestamptz)",
      );
      await dbPool.query(
        "create index if not exists \"authRateAttempt_purpose_identifier_created_idx\" on \"authRateAttempt\" (\"purpose\", \"identifier\", \"createdAt\")",
      );
      await dbPool.query(
        "create index if not exists \"authRateAttempt_purpose_ipHash_created_idx\" on \"authRateAttempt\" (\"purpose\", \"ipHash\", \"createdAt\")",
      );
      await dbPool.query(
        "create index if not exists \"authAuditLog_event_created_idx\" on \"authAuditLog\" (\"event\", \"createdAt\")",
      );
      await dbPool.query(
        "create index if not exists \"authFlag_status_score_idx\" on \"authFlag\" (\"status\", \"score\")",
      );
      await dbPool.query(
        "create table if not exists \"authLoginFailure\" (\"id\" text not null primary key, \"userId\" text, email text not null, \"failCount\" integer not null default 0, \"updatedAt\" timestamptz default CURRENT_TIMESTAMP not null)",
      );
      await dbPool.query(
        "create unique index if not exists \"authLoginFailure_email_key\" on \"authLoginFailure\" (lower(email))",
      );
    })().catch((error) => {
      ensurePromise = null;
      throw error;
    });
  }
  return ensurePromise;
}

export type AuthRequestInfo = {
  path: string;
  method: string;
  identifier: string;
  email: string | null;
  username: string | null;
  ipHash: string;
  auditIpHash: string;
  // Pre-R2 single-domain hash of the raw cf-connecting-ip spelling.
  // Read-only transition match key (see lib/client-ip.ts); never
  // written to any table.
  legacyIpHash: string;
  body: Record<string, unknown>;
};

function bodyString(body: Record<string, unknown>, key: string): string | null {
  const value = body[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export async function inspectAuthRequest(
  request: Request,
): Promise<AuthRequestInfo> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/auth/, "") || "/";
  let body: Record<string, unknown> = {};
  if (request.method === "POST") {
    try {
      const parsed: unknown = await request.clone().json();
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        body = parsed as Record<string, unknown>;
      }
    } catch {
      body = {};
    }
  }
  const emailRaw = bodyString(body, "email");
  const email = emailRaw ? emailRaw.toLowerCase() : null;
  const usernameRaw = bodyString(body, "username");
  const username = usernameRaw ? usernameRaw.toLowerCase() : null;
  const identifier = (email ?? username ?? "anon").slice(0, 254);
  return {
    path,
    method: request.method,
    identifier,
    email,
    username,
    ipHash: hashRateLimitIp(extractClientIp(request)),
    auditIpHash: hashIp(extractClientIp(request)),
    legacyIpHash: legacyHashIp(legacyExtractClientIp(request)),
    body,
  };
}

type GuardPurpose =
  | "sign-in"
  | "sign-up"
  | "reset-request"
  | "verify-resend"
  | "reset-complete"
  | "change-password";

function purposeForPath(path: string): GuardPurpose | null {
  if (path === "/sign-in/email" || path === "/sign-in/username") return "sign-in";
  if (path === "/sign-up/email") return "sign-up";
  if (path === "/request-password-reset") return "reset-request";
  if (path === "/send-verification-email") return "verify-resend";
  if (path === "/reset-password") return "reset-complete";
  if (path === "/change-password") return "change-password";
  return null;
}

export const LOGIN_FAILURE_LOCK_THRESHOLD = 5;
export const AUTO_LOCK_REASON = "Locked after 5 incorrect login attempts";
export const ACCOUNT_LOCKED_MESSAGE =
  "This account is locked after too many incorrect login attempts. Raise a request at help@intcp.online to unlock it.";
const ACCOUNT_BLOCKED_MESSAGE =
  "This account is locked on intCP. Raise a request at help@intcp.online if you think this is a mistake.";

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  retryAfterSeconds?: number,
): Response {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (retryAfterSeconds) headers["Retry-After"] = String(retryAfterSeconds);
  return new Response(JSON.stringify(body), { status, headers });
}

function retryAfterFrom(
  oldest: unknown,
  windowSeconds: number,
): number {
  if (!oldest) return windowSeconds;
  const oldestMs = new Date(oldest as string).getTime();
  const remaining = Math.ceil((oldestMs + windowSeconds * 1000 - Date.now()) / 1000);
  return Math.min(windowSeconds, Math.max(1, remaining));
}

type CountRow = { count: number; oldest: string | null };

async function countAttempts(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client: any,
  purpose: GuardPurpose,
  column: "identifier" | "ipHash",
  // Dual-read: ipHash counts pass [newRateHash, legacyHash] and match
  // ANY of them so pre-R2 rows still count; identifier counts pass a
  // single string and keep exact equality.
  value: string | string[],
  windowSeconds: number,
): Promise<CountRow> {
  const result =
    column === "ipHash"
      ? await client.query(
          'select count(*)::int as count, min("createdAt") as oldest from "authRateAttempt" where purpose = $1 and "ipHash" = ANY($2::text[]) and "createdAt" > now() - make_interval(secs => $3)',
          [purpose, value, windowSeconds],
        )
      : await client.query(
          'select count(*)::int as count, min("createdAt") as oldest from "authRateAttempt" where purpose = $1 and "identifier" = $2 and "createdAt" > now() - make_interval(secs => $3)',
          [purpose, value, windowSeconds],
        );
  return {
    count: Number(result.rows[0]?.count ?? 0),
    oldest: result.rows[0]?.oldest ?? null,
  };
}


async function countAttemptsForIpIdentifier(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client: any,
  purpose: GuardPurpose,
  identifier: string,
  ipHashes: string[],
  windowSeconds: number,
): Promise<CountRow> {
  const result = await client.query(
    'select count(*)::int as count, min("createdAt") as oldest from "authRateAttempt" where purpose = $1 and identifier = $2 and "ipHash" = ANY($3::text[]) and "createdAt" > now() - make_interval(secs => $4)',
    [purpose, identifier, ipHashes, windowSeconds],
  );
  return {
    count: Number(result.rows[0]?.count ?? 0),
    oldest: result.rows[0]?.oldest ?? null,
  };
}

type SignInAccountRow = { id: string; email: string; username: string | null };

async function resolveSignInAccount(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client: any,
  info: AuthRequestInfo,
): Promise<SignInAccountRow | null> {
  const lookup = info.email
    ? {
        text: 'select id, email, username from "user" where lower(email) = $1 limit 1',
        values: [info.email],
      }
    : info.username
      ? {
          text: 'select id, email, username from "user" where lower(username) = $1 or lower("displayUsername") = $1 limit 1',
          values: [info.username],
        }
      : null;
  if (!lookup) return null;
  const found = await client.query(lookup.text, lookup.values);
  const row = found.rows[0] as
    | { id?: unknown; email?: unknown; username?: unknown }
    | undefined;
  if (!row?.id || typeof row.email !== "string") return null;
  return {
    id: String(row.id),
    email: row.email.trim().toLowerCase(),
    username:
      typeof row.username === "string" && row.username
        ? row.username.toLowerCase()
        : null,
  };
}

export async function guardBeforeAuth(
  info: AuthRequestInfo,
): Promise<Response | null> {
  if (info.method !== "POST") return null;
  const purpose = purposeForPath(info.path);
  if (!purpose) return null;

  const client = await dbPool.connect();
  try {
    await ensureHardeningTables();
    await ensureAdminTables();
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(hashtext($1))", [
      "intcp-guard-id:" + purpose + ":" + info.identifier,
    ]);
    await client.query("select pg_advisory_xact_lock(hashtext($1))", [
      "intcp-guard-ip:" + purpose + ":" + info.ipHash,
    ]);

    const recordAttempt = async () => {
      await client.query(
        "insert into \"authRateAttempt\" (id, purpose, identifier, \"ipHash\") values ($1, $2, $3, $4)",
        [randomUUID(), purpose, info.identifier, info.ipHash],
      );
    };
    const commitBlock = async (response: Response): Promise<Response> => {
      await recordAttempt();
      await client.query("commit");
      return response;
    };

    // Admin-panel block (lib/admin.ts): a blocked email/username cannot
    // sign in or sign up again, even after the account row is gone.
    // Reset/verification-resend stay generic so blocked addresses are
    // not enumerable through those endpoints.
    if ((purpose === "sign-in" || purpose === "sign-up" || purpose === "reset-request" || purpose === "verify-resend") && (info.email || info.username)) {
      const blockedRow = await client.query(
        'select id, reason from "adminBlockedUser" where ($1::text is not null and lower(email) = $1) or ($2::text is not null and lower(username) = $2) limit 1',
        [info.email, info.username],
      );
      if (blockedRow.rows.length > 0) {
        if (purpose === "reset-request" || purpose === "verify-resend") {
          return commitBlock(
            jsonResponse(
              200,
              purpose === "reset-request"
                ? { status: true, message: "If this email exists in our system, check your email for the reset link" }
                : { status: true },
            ),
          );
        }
        return commitBlock(
          jsonResponse(403, {
            code:
              String(blockedRow.rows[0]?.reason ?? "") === AUTO_LOCK_REASON
                ? "ACCOUNT_LOCKED"
                : "ACCOUNT_BLOCKED",
            message:
              String(blockedRow.rows[0]?.reason ?? "") === AUTO_LOCK_REASON
                ? ACCOUNT_LOCKED_MESSAGE
                : ACCOUNT_BLOCKED_MESSAGE,
          }),
        );
      }
    }

    // Admin sign-in exemption (owner request): a sign-in whose identifier
    // resolves to an INTCP_ADMIN_EMAILS admin skips the custom sign-in
    // rate blocks entirely and is NOT recorded in authRateAttempt, so
    // exhausted attempts on a shared network cannot pollute the bucket
    // for others or lock the owner out of /admin. Blocked-account check
    // above still runs first; route audit logging is unchanged; the
    // Better Auth built-in 3/10s burst rule in lib/auth.ts still applies.
    if (purpose === "sign-in") {
      let isAdminSignIn = false;
      if (info.email && isAdminEmail(info.email)) {
        isAdminSignIn = true;
      } else if (info.username) {
        if (isAdminEmail(info.username)) {
          isAdminSignIn = true;
        } else {
          const userRow = await client.query(
            'select email from "user" where lower(username) = $1 or lower("displayUsername") = $1 limit 1',
            [info.username],
          );
          const resolvedEmail = userRow.rows[0]?.email;
          if (resolvedEmail && isAdminEmail(String(resolvedEmail))) {
            isAdminSignIn = true;
          } else if (!resolvedEmail && isAdminEmail(info.identifier)) {
            isAdminSignIn = true;
          }
        }
      } else if (isAdminEmail(info.identifier)) {
        isAdminSignIn = true;
      }
      if (isAdminSignIn) {
        await client.query("commit");
        return null;
      }
    }

    if (purpose === "sign-up" && info.email) {
      if (isDisposableEmail(info.email)) {
        await client.query(
          "insert into \"authFlag\" (id, email, username, \"ipHash\", score, reasons) values ($1, $2, $3, $4, $5, $6)",
          [randomUUID(), info.email, info.username, info.ipHash, 100, "disposable_domain"],
        );
        return commitBlock(
          jsonResponse(400, {
            code: "EMAIL_DOMAIN_NOT_ALLOWED",
            message: "Use a permanent email address. Temporary inboxes cannot be used for signup.",
          }),
        );
      }
      const blockingFlag = await client.query(
        "select id from \"authFlag\" where \"ipHash\" = ANY($1::text[]) and \"status\" = 'pending' and score >= 90 and \"createdAt\" > now() - interval '24 hours' limit 1",
        [[info.ipHash, info.legacyIpHash]],
      );
      if (blockingFlag.rows.length > 0) {
        return commitBlock(
          jsonResponse(403, {
            code: "SIGNUP_TEMPORARILY_BLOCKED",
            message: "Account creation is temporarily unavailable from this network. Try again later, or contact help@intcp.online.",
          }),
        );
      }
    }

    let blockedRetry: number | null = null;
    let genericMailSuccess = false;
    let signInPerIdentifierBlocked = false;
    let signInPerIpBlocked = false;
    if (purpose === "sign-in") {
      const perIdentifier = await countAttemptsForIpIdentifier(client, purpose, info.identifier, [info.ipHash, info.legacyIpHash], 15 * 60);
      const perIp = await countAttempts(client, purpose, "ipHash", [info.ipHash, info.legacyIpHash], 15 * 60);
      if (perIdentifier.count >= 5) {
        blockedRetry = retryAfterFrom(perIdentifier.oldest, 15 * 60);
        signInPerIdentifierBlocked = true;
      } else if (perIp.count >= 30) {
        blockedRetry = retryAfterFrom(perIp.oldest, 15 * 60);
        signInPerIpBlocked = true;
      }
    } else if (purpose === "sign-up") {
      const perIdentifier = await countAttemptsForIpIdentifier(client, purpose, info.identifier, [info.ipHash, info.legacyIpHash], 60 * 60);
      const perIp = await countAttempts(client, purpose, "ipHash", [info.ipHash, info.legacyIpHash], 60 * 60);
      if (perIdentifier.count >= 3) blockedRetry = retryAfterFrom(perIdentifier.oldest, 60 * 60);
      else if (perIp.count >= 3) blockedRetry = retryAfterFrom(perIp.oldest, 60 * 60);
    } else if (purpose === "reset-request" || purpose === "verify-resend") {
      const perIdentifier = await countAttemptsForIpIdentifier(client, purpose, info.identifier, [info.ipHash, info.legacyIpHash], 60 * 60);
      if (perIdentifier.count >= 3) genericMailSuccess = true;
    } else {
      // reset-complete / change-password: 5 per 15 min per IP.
      const perIp = await countAttempts(client, purpose, "ipHash", [info.ipHash, info.legacyIpHash], 15 * 60);
      if (perIp.count >= 5) blockedRetry = retryAfterFrom(perIp.oldest, 15 * 60);
    }

    // Lockout ordering: a tripped sign-in limiter must not mask the
    // per-account lock. Existing non-admin accounts still reach the
    // handler when the IP+identifier block tripped (the 5-strike
    // lock bounds that pair globally), and for the decisive attempt
    // under the per-IP block (failCount already >= 4). The handler
    // outcome is then counted by recordSignInOutcome: a 5th wrong
    // attempt locks and answers ACCOUNT_LOCKED (423 redirect), a
    // correct one succeeds and resets the counter. Nonexistent
    // emails keep the 429 below and are never counted.
    if (blockedRetry !== null && purpose === "sign-in") {
      const account = await resolveSignInAccount(client, info);
      if (account && !isAdminEmail(account.email)) {
        let allowHandler = signInPerIdentifierBlocked;
        if (!allowHandler && signInPerIpBlocked) {
          const failure = await client.query(
            'select "failCount" from "authLoginFailure" where lower(email) = $1',
            [account.email],
          );
          allowHandler =
            Number(failure.rows[0]?.failCount ?? 0) >=
            LOGIN_FAILURE_LOCK_THRESHOLD - 1;
        }
        if (allowHandler) {
          await recordAttempt();
          await client.query("commit");
          return null;
        }
      }
    }

    if (blockedRetry !== null) {
      return commitBlock(
        jsonResponse(
          429,
          {
            code: "RATE_LIMITED",
            message: "Too many attempts. Please wait a bit and try again.",
          },
          blockedRetry,
        ),
      );
    }
    if (genericMailSuccess) {
      // Mirror Better Auth's own generic bodies exactly, so a suppressed
      // request is indistinguishable from one that reached the handler.
      return commitBlock(
        jsonResponse(
          200,
          purpose === "reset-request"
            ? {
                status: true,
                message:
                  "If this email exists in our system, check your email for the reset link",
              }
            : { status: true },
        ),
      );
    }

    if (purpose === "sign-up" && info.email) {
      const reasons: string[] = [];
      let score = 0;
      const ipHour = await countAttempts(client, purpose, "ipHash", [info.ipHash, info.legacyIpHash], 60 * 60);
      if (ipHour.count >= 2) {
        score += 45;
        reasons.push("ip_signup_velocity_1h");
      } else if (ipHour.count === 1) {
        score += 25;
        reasons.push("ip_signup_velocity_1h");
      }
      const ipDay = await countAttempts(client, purpose, "ipHash", [info.ipHash, info.legacyIpHash], 24 * 60 * 60);
      if (ipDay.count >= 5) {
        score += 30;
        reasons.push("ip_signup_velocity_24h");
      }
      const ipBurst = await countAttempts(client, purpose, "ipHash", [info.ipHash, info.legacyIpHash], 10 * 60);
      if (ipBurst.count >= 2) {
        score += 20;
        reasons.push("signup_burst_10m");
      }
      if (hasEmailAliasVariant(info.email)) {
        score += 15;
        reasons.push("email_alias_variant");
      }
      const canonical = canonicalEmail(info.email);
      if (canonical !== info.email) {
        const existing = await client.query(
          "select email from \"user\" where lower(email) <> $1 limit 500",
          [info.email],
        );
        for (const row of existing.rows as Array<{ email: string }>) {
          if (canonicalEmail(row.email) === canonical) {
            score += 100;
            reasons.push("canonical_email_duplicate");
            break;
          }
        }
      }
      if (info.username) {
        const taken = await client.query(
          "select id from \"user\" where username = $1 limit 1",
          [info.username],
        );
        if (taken.rows.length > 0) {
          score += 20;
          reasons.push("username_taken_probe");
        }
      }
      // authAuditLog rows store the AUDIT hash (auditAuthEvent below
      // writes info.auditIpHash) - never the rate hash. Pre-R2 rows
      // stored the legacy single-domain hash, so match either the
      // audit identity or the legacy identity, never ipHash/rate.
      const verifyFailures = await client.query(
        "select count(*)::int as count from \"authAuditLog\" where event = 'email_verify_failed' and \"ipHash\" = ANY($1::text[]) and \"createdAt\" > now() - interval '24 hours'",
        [[info.auditIpHash, info.legacyIpHash]],
      );
      if (Number(verifyFailures.rows[0]?.count ?? 0) >= 3) {
        score += 30;
        reasons.push("repeated_verify_failures");
      }
      if (score >= 40) {
        await client.query(
          "insert into \"authFlag\" (id, email, username, \"ipHash\", score, reasons) values ($1, $2, $3, $4, $5, $6)",
          [randomUUID(), info.email, info.username, info.ipHash, score, reasons.join(",")],
        );
      }
      await recordAttempt();
      await client.query("commit");
      if (score >= 90) {
        return jsonResponse(403, {
          code: "SIGNUP_TEMPORARILY_BLOCKED",
          message: "Account creation is temporarily unavailable from this network. Try again later, or contact help@intcp.online.",
        });
      }
      return null;
    }

    await recordAttempt();
    await client.query("commit");
    return null;
  } catch (error) {
    try {
      await client.query("rollback");
    } catch {
      // connection already broken; nothing to roll back
    }
    console.error(
      "[intcp-auth-guard] guard unavailable: " +
        (error instanceof Error ? error.message : "unknown error"),
    );
    return jsonResponse(503, {
      code: "AUTH_UNAVAILABLE",
      message: "Authentication is temporarily unavailable. Please try again shortly.",
    });
  } finally {
    client.release();
  }
}

/**
 * Post-handler sign-in outcome accounting for the 5-strike lockout.
 * Called by the route wrapper only when the Better Auth handler ran
 * (limiter-blocked attempts for nonexistent accounts never reach it;
 * existing-account attempts tripping the sign-in limiter still do,
 * per the ordering exception in guardBeforeAuth). Returns true when this
 * attempt locked the account, so the wrapper can replace the response
 * with the ACCOUNT_LOCKED lock message on the locking attempt itself
 * (the login flow redirects that code to the 423 page).
 * Failures here never throw into the auth response: counting is
 * best-effort and only logs a reason-only line on error.
 *
 * Counter and lock are server-side per account (authLoginFailure /
 * adminBlockedUser keyed by the account email in the database) —
 * never per browser, per IP, cookie-only or localStorage-only. Wrong
 * attempts from any device/browser/IP aggregate into the same
 * counter, and a locked account is refused on every later sign-in
 * attempt from anywhere until an admin unblocks it in /admin.
 */
export async function recordSignInOutcome(
  info: AuthRequestInfo,
  status: number,
  errorCode: string | null,
): Promise<boolean> {
  if (info.method !== "POST") return false;
  if (purposeForPath(info.path) !== "sign-in") return false;
  const ok = status >= 200 && status < 300;
  const normalizedCode = errorCode?.trim().toUpperCase() ?? null;
  const codeInvalidCredentials =
    normalizedCode === "INVALID_EMAIL_OR_PASSWORD" ||
    normalizedCode === "INVALID_USERNAME_OR_PASSWORD";
  // A sign-in 401 from the handler is an incorrect-credentials failure
  // even when the wrapper could not extract a matching error code from
  // the response body (nonexistent accounts take the same 401 path and
  // are still excluded by the account lookup below; correct-password
  // but unverified sign-ins answer 403, never 401, so they cannot be
  // counted by this fallback). Counting must never silently depend on
  // body-shape extraction alone: log (reason only, no identifier) when
  // the fallback fires so a future mismatch is visible in the journal.
  const invalidCredentials = codeInvalidCredentials || status === 401;
  if (!ok && status === 401 && !codeInvalidCredentials) {
    console.error(
      "[intcp-auth-guard] sign-in 401 counted by status fallback (code missing or mismatched)",
    );
  }
  if (!ok && !invalidCredentials) return false;
  let locked = false;
  const client = await dbPool.connect();
  try {
    await ensureHardeningTables();
    await ensureAdminTables();
    await client.query("begin");
    const lookup = info.email
      ? {
          text: 'select id, email, username from "user" where lower(email) = $1 limit 1',
          values: [info.email],
        }
      : info.username
        ? {
            text: 'select id, email, username from "user" where lower(username) = $1 or lower("displayUsername") = $1 limit 1',
            values: [info.username],
          }
        : null;
    if (!lookup) {
      await client.query("commit");
      return false;
    }
    const found = await client.query(lookup.text, lookup.values);
    const userRow = found.rows[0] as { id?: unknown; email?: unknown; username?: unknown } | undefined;
    if (!userRow?.id || typeof userRow.email !== "string") {
      // Nonexistent account: never counted (anti-enumeration preserved).
      await client.query("commit");
      return false;
    }
    const userId = String(userRow.id);
    const accountEmail = userRow.email.trim().toLowerCase();
    const accountUsername =
      typeof userRow.username === "string" && userRow.username
        ? userRow.username.toLowerCase()
        : null;
    await client.query("select pg_advisory_xact_lock(hashtext($1))", [
      `intcp-login-fail:${accountEmail}`,
    ]);
    if (ok) {
      // Successful login resets the consecutive-failure count. Admin
      // accounts never accumulate a row, so this is a no-op for them.
      await client.query('delete from "authLoginFailure" where lower(email) = $1', [accountEmail]);
      await client.query("commit");
      return false;
    }
    if (isAdminEmail(accountEmail)) {
      // Admin allowlist accounts are exempt from counting and locking,
      // matching the sign-in rate-limit exemption in guardBeforeAuth.
      await client.query("commit");
      return false;
    }
    const alreadyBlocked = await client.query(
      'select id from "adminBlockedUser" where lower(email) = $1 limit 1',
      [accountEmail],
    );
    if (alreadyBlocked.rows.length > 0) {
      await client.query("commit");
      return true;
    }
    const counted = await client.query(
      `insert into "authLoginFailure" (id, "userId", email, "failCount")
       values ($1, $2, $3, 1)
       on conflict (lower(email)) do update
         set "userId" = excluded."userId",
             "failCount" = "authLoginFailure"."failCount" + 1,
             "updatedAt" = now()
       returning "failCount"`,
      [randomUUID(), userId, accountEmail],
    );
    const count = Number((counted.rows[0] as { failCount?: unknown })?.failCount ?? 0);
    if (count < LOGIN_FAILURE_LOCK_THRESHOLD) {
      await client.query("commit");
      return false;
    }
    // 5th consecutive incorrect attempt: lock through the existing admin
    // block (same row blockUser writes), revoke sessions, clear counter.
    await client.query(
      `insert into "adminBlockedUser" (id, "userId", email, username, reason, "createdByEmail")
       values ($1, $2, $3, $4, $5, 'system')
       on conflict (lower(email)) do update
         set "userId" = excluded."userId", username = excluded.username, reason = excluded.reason`,
      [randomUUID(), userId, accountEmail, accountUsername, AUTO_LOCK_REASON],
    );
    await client.query('delete from "session" where "userId" = $1', [userId]);
    await client.query('delete from "authLoginFailure" where lower(email) = $1', [accountEmail]);
    await client.query(
      'insert into "adminAuditLog" (id, "adminUserId", "adminEmail", action, "targetUserId", "targetEmail", "targetUsername", detail, "ipHash") values ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
      [
        randomUUID(),
        null,
        "system",
        "user_auto_locked",
        userId,
        accountEmail,
        accountUsername,
        `${LOGIN_FAILURE_LOCK_THRESHOLD} incorrect login attempts`,
        info.auditIpHash,
      ],
    );
    await client.query("commit");
    locked = true;
  } catch {
    try {
      await client.query("rollback");
    } catch {
      // connection already broken
    }
    console.error("[intcp-auth-guard] login failure counting failed");
    return false;
  } finally {
    client.release();
  }
  if (locked) {
    console.error("[intcp-auth-guard] account locked after 5 incorrect login attempts");
  }
  return locked;
}

function auditEventFor(path: string, method: string, status: number): string | null {
  const ok = status >= 200 && status < 300;
  if (method === "GET" && path === "/verify-email") {
    // A successful click sets the session and 302-redirects to the
    // callback URL; only non-redirect outcomes are failures.
    return ok || status === 302 ? "email_verified" : "email_verify_failed";
  }
  if (method !== "POST") return null;
  switch (path) {
    case "/sign-up/email":
      return ok ? "signup_success" : "signup_failure";
    case "/sign-in/email":
    case "/sign-in/username":
      return ok ? "signin_success" : "signin_failure";
    case "/request-password-reset":
      return ok ? "reset_requested" : "reset_request_failed";
    case "/send-verification-email":
      return ok ? "verification_resend_requested" : "verification_resend_failed";
    case "/reset-password":
      return ok ? "password_reset_success" : "password_reset_failure";
    case "/change-password":
      return ok ? "password_change_success" : "password_change_failure";
    case "/sign-out":
      return ok ? "signout" : null;
    case "/update-user":
      return ok ? "profile_updated" : "profile_update_failure";
    default:
      return null;
  }
}

/**
 * Write one audit row for a completed auth request. Never throws and
 * never logs passwords/tokens: only event, identifier, email, user id
 * (when the response carried one), status and the salted IP hash.
 */
export async function auditAuthEvent(
  info: AuthRequestInfo,
  status: number,
  userId?: string | null,
): Promise<void> {
  const event = auditEventFor(info.path, info.method, status);
  if (!event) return;
  try {
    await ensureHardeningTables();
    await dbPool.query(
      "insert into \"authAuditLog\" (id, event, identifier, email, \"ipHash\", \"userId\", status) values ($1, $2, $3, $4, $5, $6, $7)",
      [
        randomUUID(),
        event,
        info.identifier,
        info.email,
        info.auditIpHash,
        userId ?? null,
        status,
      ],
    );
  } catch {
    console.error("[intcp-auth-guard] audit write failed");
  }
}
