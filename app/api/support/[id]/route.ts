import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { originMismatch } from "@/lib/admin";
import {
  getUserThread,
  postUserMessage,
  rateUserThread,
  setThreadNotify,
  SupportError,
  type UserIdentity,
} from "@/lib/inbox";

/**
 * GET /api/support/[id]  - one of the signed-in user's own threads.
 *   Pure read: it never moves the read marker. Other users' threads 404.
 * POST /api/support/[id] { action: "mark_read" } - mark the thread read
 *   for the user (the client sends this right after opening it).
 * POST /api/support/[id] { body } - append a user message. Resolved
 *   threads are closed for messaging (409; rating only). At most 2 user messages may be sent since
 *   the last admin reply (enforced in lib/inbox.ts).
 * POST /api/support/[id] { action: "rate", rating } - owner star rating,
 *   resolved threads only, integer 1-5. The first rating locks the
 *   thread: later change attempts are rejected (409).
 * POST /api/support/[id] { action: "notify", notify } - owner bell
 *   opt-in for this thread (boolean, default off): while on, team
 *   reply/resolution copy emails carrying the reply text go to the
 *   owner; while off no such copy is sent (the generic resolved mail
 *   still always goes out on resolve).
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function sessionIdentity(request: NextRequest): Promise<UserIdentity | null> {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    const user = session?.user;
    if (!user?.id || !user?.email) return null;
    const candidate = user as unknown as Record<string, unknown>;
    return {
      id: user.id,
      name: typeof user.name === "string" && user.name ? user.name : user.email,
      email: user.email,
      username: typeof candidate.username === "string" ? candidate.username : null,
      displayUsername:
        typeof candidate.displayUsername === "string" ? candidate.displayUsername : null,
    };
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await sessionIdentity(request);
  if (!user) {
    return NextResponse.json({ status: "unauthenticated" }, { status: 401 });
  }
  const { id } = await context.params;
  try {
    const thread = await getUserThread(user.id, id, { markRead: false });
    if (!thread) return NextResponse.json({ status: "not_found" }, { status: 404 });
    return NextResponse.json(
      { status: "ok", thread },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[support] thread load failed", error);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await sessionIdentity(request);
  if (!user) {
    return NextResponse.json({ status: "unauthenticated" }, { status: 401 });
  }
  // Same-origin guard for cookie-authenticated writes (present-but-
  // mismatched Origin only; see originMismatch in lib/admin.ts).
  if (originMismatch(request)) {
    return NextResponse.json({ status: "error", error: "Request origin not allowed." }, { status: 403 });
  }
  const { id } = await context.params;
  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    return NextResponse.json({ status: "invalid" }, { status: 400 });
  }
  try {
    const action = typeof body.action === "string" ? body.action : "";
    if (action === "mark_read") {
      const thread = await getUserThread(user.id, id, { markRead: true });
      if (!thread) return NextResponse.json({ status: "not_found" }, { status: 404 });
      return NextResponse.json(
        { status: "ok", thread },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (action === "rate") {
      const thread = await rateUserThread(user.id, id, body.rating);
      if (!thread) return NextResponse.json({ status: "not_found" }, { status: 404 });
      return NextResponse.json(
        { status: "ok", thread },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (action === "notify") {
      const thread = await setThreadNotify(user.id, id, body.notify);
      if (!thread) return NextResponse.json({ status: "not_found" }, { status: 404 });
      return NextResponse.json(
        { status: "ok", thread },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (action) {
      return NextResponse.json({ status: "error", error: "Unknown action." }, { status: 400 });
    }
    const thread = await postUserMessage(user, id, body.body);
    if (!thread) return NextResponse.json({ status: "not_found" }, { status: 404 });
    return NextResponse.json(
      { status: "ok", thread },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof SupportError) {
      return NextResponse.json({ status: "error", error: error.message }, { status: error.status });
    }
    console.error("[support] message failed", error);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
