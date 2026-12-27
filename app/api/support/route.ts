import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { originMismatch } from "@/lib/admin";
import {
  createUserThread,
  listUserThreads,
  SupportError,
  type UserIdentity,
} from "@/lib/inbox";

/**
 * GET /api/support
 * POST /api/support { body, source?, failureContext? }
 *
 * The signed-in user's own support inbox (Yours panel + playground
 * failure reports). Session required for both methods: guests get 401.
 * The user identity always comes from the verified Better Auth session,
 * never from the request body. Playground failure reports auto-attach
 * the ran code, stdin, output/error, timings and browser/device info
 * as failure context (capped in lib/inbox.ts). Open threads are
 * capped by source in lib/inbox.ts: 2 general/yours, 3 playground
 * reports, 5 total per user.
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

export async function GET(request: NextRequest) {
  const user = await sessionIdentity(request);
  if (!user) {
    return NextResponse.json({ status: "unauthenticated" }, { status: 401 });
  }
  try {
    const threads = await listUserThreads(user.id);
    const unreadTotal = threads.reduce((sum, t) => sum + t.unreadForViewer, 0);
    return NextResponse.json(
      { status: "ok", threads, unreadTotal },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[support] list failed", error);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const user = await sessionIdentity(request);
  if (!user) {
    return NextResponse.json({ status: "unauthenticated" }, { status: 401 });
  }
  // Same-origin guard for cookie-authenticated writes (present-but-
  // mismatched Origin only; see originMismatch in lib/admin.ts).
  if (originMismatch(request)) {
    return NextResponse.json({ status: "error", error: "Request origin not allowed." }, { status: 403 });
  }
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
    const thread = await createUserThread(user, {
      body: body.body,
      source: body.source,
      failureContext: body.failureContext,
    });
    return NextResponse.json(
      { status: "ok", thread },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof SupportError) {
      return NextResponse.json({ status: "error", error: error.message }, { status: error.status });
    }
    console.error("[support] create failed", error);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
