import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { originMismatch } from "@/lib/admin";
import { getProblemBySlug } from "@/lib/problems";
import { listSavedProblems, setSavedProblem } from "@/lib/saved-problems";

/**
 * GET /api/saved
 * POST /api/saved { slug, saved }
 *
 * The signed-in user's saved walkthroughs, shown on /yours.
 *
 * - Session required for both methods: guests get 401. The user id always
 *   comes from the verified Better Auth session, never from the body, so
 *   saves can never be read or changed for someone else.
 * - Only slugs of known intCP problems are accepted (400 otherwise);
 *   `saved` must be a boolean (400 otherwise).
 * - POST is an idempotent set-state: saved=true inserts (a repeat save is
 *   a no-op), saved=false deletes. The client toggles optimistically and
 *   rolls back unless the reply confirms the same state.
 * - DB/session failures fail closed: session lookup errors read as
 *   unauthenticated (401), save/list errors as a plain 500 with no detail.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function sessionUserId(request: NextRequest): Promise<string | null> {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    return session?.user?.id ?? null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const userId = await sessionUserId(request);
  if (!userId) {
    return NextResponse.json({ status: "unauthenticated" }, { status: 401 });
  }
  try {
    const saved = await listSavedProblems(userId);
    return NextResponse.json(
      {
        status: "ok",
        saved: saved.map((entry) => ({
          slug: entry.slug,
          savedAt: entry.savedAt instanceof Date ? entry.savedAt.toISOString() : String(entry.savedAt),
        })),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[saved] list failed", error);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const userId = await sessionUserId(request);
  if (!userId) {
    return NextResponse.json({ status: "unauthenticated" }, { status: 401 });
  }
  // Same-origin guard for cookie-authenticated writes (present-but-
  // mismatched Origin only; see originMismatch in lib/admin.ts).
  if (originMismatch(request)) {
    return NextResponse.json({ status: "error", error: "Request origin not allowed." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ status: "invalid" }, { status: 400 });
  }

  const slug = (body as { slug?: unknown } | null)?.slug;
  const saved = (body as { saved?: unknown } | null)?.saved;
  if (typeof slug !== "string" || !getProblemBySlug(slug) || typeof saved !== "boolean") {
    return NextResponse.json({ status: "invalid" }, { status: 400 });
  }

  try {
    await setSavedProblem(userId, slug, saved);
    return NextResponse.json({ status: "ok", slug, saved });
  } catch (error) {
    console.error("[saved] set failed", error);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
