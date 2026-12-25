import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import {
  auditAuthEvent,
  guardBeforeAuth,
  inspectAuthRequest,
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

async function handle(request: Request): Promise<Response> {
  const info = await inspectAuthRequest(request);
  const blocked = await guardBeforeAuth(info);
  if (blocked) {
    await auditAuthEvent(info, blocked.status);
    return blocked;
  }
  const dispatch = request.method === "POST" ? handler.POST : handler.GET;
  const response = await dispatch(request);
  await auditAuthEvent(info, response.status, await responseUserId(response));
  return response;
}

export const POST = handle;
export const GET = handle;
