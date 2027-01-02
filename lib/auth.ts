import { randomBytes } from "node:crypto";
import { APIError, betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { username } from "better-auth/plugins";
import { newPasswordProblem } from "./common-passwords";
import { isDisposableEmail } from "./disposable-emails";
import { dbPool } from "./db";
import { sendResetPasswordMail, sendVerificationMail, sendWelcomeOnceForUser } from "./mail";

/**
 * Better Auth server configuration (Phase 2 of the login/signup roadmap).
 *
 * Server-only: import this from route handlers / server components, never
 * from client components. Secrets come from the server environment
 * (/opt/intcp/.env on the VM) — BETTER_AUTH_SECRET (>= 32 chars, generated
 * with `openssl rand -base64 32`) and DATABASE_URL. Neither value may be
 * committed to git or pasted into chat.
 *
 * Phase 4 (mail, done locally): emailVerification.sendVerificationEmail
 * and emailAndPassword.sendResetPassword send via iCloud SMTP
 * (no-reply@intcp.online) through lib/mail.ts, which applies the
 * anti mail-bombing caps before every send. requireEmailVerification
 * keeps new accounts pending - no session, no sign-in - until the
 * email link is clicked.
 * Phase 5 strict hardening (lib/auth-guard.ts wraps the route: exact
 * IP+email rate limits, flag scoring/review queue, audit log):
 * hooks.before below enforces the password rules (12+ chars, letter +
 * digit, bundled common-password rejection, must differ from the
 * current password on change) and disposable-domain rejection on
 * signup, customRules pin the built-in burst windows explicitly, and
 * the cookie cache is DISABLED so a revoked/rotated session is gone
 * immediately instead of lingering up to 5 minutes. Every login still
 * mints a fresh session token (rotation), password reset/change
 * revokes sessions, and trustedProxies makes the built-in limiter see
 * the real client IP behind the single local Caddy proxy.
 *
 * The username plugin stores a unique lowercase `username` plus a
 * case-preserving `displayUsername` — the signup/profile UI already
 * collects both, so they must never be dropped silently.
 */

const isProductionBuild =
  process.env.NEXT_PHASE === "phase-production-build";
const isProduction = process.env.NODE_ENV === "production" && !isProductionBuild;
const configuredBaseURL = process.env.BETTER_AUTH_URL?.trim();

// In production the canonical URL must come from the server env (the VM
// .env sets BETTER_AUTH_URL=https://intcp.online) — silently falling back
// to localhost would mint links/cookies for the wrong origin, and
// localhost must never be a trusted origin in prod. The sole exception
// is the CI production build (NEXT_PHASE set), which collects route
// metadata with no server env and never serves a request.
const baseURL = configuredBaseURL || (isProductionBuild ? "http://localhost:3000" : undefined);

const trustedOrigins = [
  ...new Set(
    [baseURL, "https://intcp.online", isProduction ? undefined : "http://localhost:3000"].filter(
      (value): value is string => Boolean(value),
    ),
  ),
];


function passwordField(body: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = body[key];
    if (typeof value === "string" && value) return value;
  }
  return null;
}

const strictPasswordHook = createAuthMiddleware(async (ctx) => {
  const path = ctx.path ?? "";
  const body = (ctx.body ?? {}) as Record<string, unknown>;
  if (path === "/sign-up/email") {
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (email && isDisposableEmail(email)) {
      throw APIError.from("BAD_REQUEST", {
        code: "EMAIL_DOMAIN_NOT_ALLOWED",
        message: "Use a permanent email address. Temporary inboxes cannot be used for signup.",
      });
    }
    const password = passwordField(body, ["password"]);
    const problem = password ? newPasswordProblem(password) : "Choose a password.";
    if (problem) {
      throw APIError.from("BAD_REQUEST", {
        code: problem.includes("too common") ? "PASSWORD_TOO_COMMON" : "INVALID_NEW_PASSWORD",
        message: problem,
      });
    }
    const localPart = email.split("@")[0] ?? "";
    if (localPart.length >= 4 && password && password.toLowerCase().includes(localPart)) {
      throw APIError.from("BAD_REQUEST", {
        code: "PASSWORD_TOO_COMMON",
        message: "Your password must not contain your email name. Choose a different one.",
      });
    }
  }
  if (path === "/change-password" || path === "/reset-password") {
    const next = passwordField(body, ["newPassword", "password"]);
    const problem = next ? newPasswordProblem(next) : "Choose a password.";
    if (problem) {
      throw APIError.from("BAD_REQUEST", {
        code: problem.includes("too common") ? "PASSWORD_TOO_COMMON" : "INVALID_NEW_PASSWORD",
        message: problem,
      });
    }
    const current = passwordField(body, ["currentPassword"]);
    if (current && next === current) {
      throw APIError.from("BAD_REQUEST", {
        code: "INVALID_NEW_PASSWORD",
        message: "Choose a different password from your current one.",
      });
    }
  }
});

export const auth = betterAuth({
  database: dbPool,
  baseURL,
  // Undefined when the server env is not configured yet, so requests fail
  // loudly instead of ever falling back to a committed placeholder secret.
  // Exception: during `next build` (NEXT_PHASE=phase-production-build) the
  // CI build has no server .env and only collects route metadata — a
  // random per-build secret keeps that step clean. It never serves a
  // request: the VM build that serves traffic runs with the real
  // /opt/intcp/.env, and any other runtime without the env fails loudly.
  secret:
    process.env.BETTER_AUTH_SECRET ??
    (isProductionBuild ? randomBytes(32).toString("base64") : undefined),
  trustedOrigins,
  plugins: [
    username({
      // Match the UI rules exactly: 3-20 chars, letters/numbers/underscores,
      // starting with a letter or number. Stored lowercase; the original
      // case is kept in displayUsername.
      minUsernameLength: 3,
      maxUsernameLength: 20,
      usernameValidator: (value) =>
        /^[A-Za-z0-9][A-Za-z0-9_]{2,19}$/.test(value),
    }),
  ],
  emailVerification: {
    // Sent via iCloud SMTP by lib/mail.ts (guarded against mail bombing).
    sendVerificationEmail: async (data, request) => {
      await sendVerificationMail(data, request);
    },
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    // Verification links stay usable for 24 hours.
    expiresIn: 60 * 60 * 24,
  },
  emailAndPassword: {
    enabled: true,
    // Roadmap decision: strict pending-until-verified. Sign-up returns
    // no session and sign-in is refused (EMAIL_NOT_VERIFIED, re-sending
    // the verification mail) until the email is verified.
    requireEmailVerification: true,
    // Roadmap decision: minimum 12 characters (enforced server-side here;
    // letter+digit and common-password rules run in strictPasswordHook).
    minPasswordLength: 12,
    maxPasswordLength: 128,
    sendResetPassword: async (data, request) => {
      await sendResetPasswordMail(data, request);
    },
    // Reset links: valid 1 hour, single use; a newer sent link retires
    // older ones (lib/mail.ts), and completing a reset revokes sessions.
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
  },
  session: {
    // 7 days, refreshed at most once a day.
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    // Phase 5: cookie cache OFF. With it on, a revoked session (sign-out,
    // password change/reset revoking other sessions) could keep passing
    // getSession from the signed cookie for up to 5 minutes. Disabled,
    // revocation and rotation take effect on the very next request.
    cookieCache: {
      enabled: false,
    },
  },
  advanced: {
    ipAddress: {
      // Cloudflare sets cf-connecting-ip to the real visitor IP. It is
      // the ONLY trusted header (aligned with lib/client-ip.ts): no
      // x-forwarded-for fallback - behind Cloudflare its last entry is
      // an edge IP, and direct callers can spoof both XFF and X-Real-IP.
      // Absent/invalid cf-connecting-ip stores a null IP, matching the
      // custom guards' shared "unknown" bucket. ipv6Subnet 64 is pinned
      // explicitly: the built-in limiter and session ipAddress use the
      // IPv6 /64 network identity, aligned with hashRateLimitIp() in
      // lib/client-ip.ts (audit attribution there keeps the full
      // canonical address). NOTE (privacy): Better Auth stores this
      // normalized IP RAW in session.ipAddress - the only raw-IP table;
      // every custom guard table stores salted hashes only.
      // trustedProxies stays
      // loopback for the local proxy hop. See lib/client-ip.ts for the
      // peer-boundary precondition (tunnel/CF-only origin entry).
      ipAddressHeaders: ["cf-connecting-ip"],
      ipv6Subnet: 64,
      trustedProxies: ["127.0.0.1", "::1"],
    },
    defaultCookieAttributes: {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
    },
  },
  hooks: {
    before: strictPasswordHook,
  },
  databaseHooks: {
    // One-time welcome mail (lib/mail.ts): fired when a user update
    // leaves the account verified (verification just completed) and on
    // every new session (already-verified users on their next sign-in).
    // sendWelcomeOnceForUser re-checks verified state in the DB and the
    // unique welcomeMailSend row makes it exactly once — no endpoint can
    // trigger it, and it never throws into the auth flow.
    user: {
      update: {
        after: async (user) => {
          if (user.emailVerified) {
            await sendWelcomeOnceForUser(user.id);
          }
        },
      },
    },
    session: {
      create: {
        after: async (session) => {
          await sendWelcomeOnceForUser(session.userId);
        },
      },
    },
  },
  rateLimit: {
    // Built-in layer (IP+path). The exact roadmap IP+email limits sit in
    // lib/auth-guard.ts in front of this. customRules pin the burst
    // windows the built-in special rules would otherwise choose
    // implicitly: 3 per 10s on credential endpoints, 3 per 60s on the
    // mail-request endpoints, 5 per 60s on reset completion.
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 10, max: 3 },
      "/sign-in/username": { window: 10, max: 3 },
      "/sign-up/email": { window: 10, max: 3 },
      "/change-password": { window: 10, max: 3 },
      "/change-email": { window: 10, max: 3 },
      "/request-password-reset": { window: 60, max: 3 },
      "/send-verification-email": { window: 60, max: 3 },
      "/reset-password": { window: 60, max: 5 },
    },
  },
});

export type Session = typeof auth.$Infer.Session;
export type User = Session["user"];
