import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import {
  ACCOUNT_LOCKED_MESSAGE,
  auditAuthEvent,
  guardBeforeAuth,
  inspectAuthRequest,
  recordSignInOutcome,
} from "@/lib/auth-guard";

// Catch-all handler for /api/auth/* (sign-in, sign-up, sign-out, session).
// Auth tables: user / session / account / verification (created by
// `npm run auth:migrate` on the server — Phase 7 deploy step).
//
// Phase 5: every request passes the strict guard in lib/auth-guard.ts
// first (exact IP+email rate limits, signup flag scoring, disposable
// rejection), then the Better Auth handler, then writes one audit row.
// Guard/audit failures never leak passwords or tokens: only the path,
// email/username identifier, status and salted IP hash are used.
const handler = toNextJsHandler(auth);

async function responseUserId(response: Response): Promise<string | null> {
  try {
    const parsed: unknown = await response.clone().json();
    if (parsed && typeof parsed === "object") {
      const user = (parsed as { user?: { id?: unknown } }).user;
      if (user && typeof user.id === "string") return user.id;
      const direct = (parsed as { id?: unknown }).id;
      if (typeof direct === "string") return direct;
    }
  } catch {
    // non-JSON response (redirects etc.) - no user id to audit
  }
  return null;
}

async function responseErrorCode(response: Response): Promise<string | null> {
  try {
    const parsed: unknown = await response.clone().json();
    if (parsed && typeof parsed === "object") {
      const code = (parsed as { code?: unknown }).code;
      if (typeof code === "string" && code) return code;
    }
  } catch {
    // non-JSON response - no error code to classify
  }
  return null;
}

async function handle(request: Request): Promise<Response> {
  const info = await inspectAuthRequest(request);
  const blocked = await guardBeforeAuth(info);
  if (blocked) {
    await auditAuthEvent(info, blocked.status);
    return blocked;
  }
  const dispatch = request.method === "POST" ? handler.POST : handler.GET;
  const response = await dispatch(request);
  const userId = await responseUserId(response);
  // 5-strike sign-in lockout: count only true incorrect-credential
  // failures for existing non-admin accounts (reset on success). The
  // locking attempt itself answers with the ACCOUNT_LOCKED lock
  // message (login flow redirects it to the 423 page); later attempts are refused by guardBeforeAuth.
  let finalResponse = response;
  const locked = await recordSignInOutcome(
    info,
    response.status,
    await responseErrorCode(response),
  );
  if (locked && !(response.status >= 200 && response.status < 300)) {
    finalResponse = new Response(
      JSON.stringify({ code: "ACCOUNT_LOCKED", message: ACCOUNT_LOCKED_MESSAGE }),
      { status: 403, headers: { "Content-Type": "application/json" } },
    );
  }
  await auditAuthEvent(info, finalResponse.status, userId);
  return finalResponse;
}

export const POST = handle;
export const GET = handle;
