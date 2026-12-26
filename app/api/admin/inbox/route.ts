import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { listAdminThreads } from "@/lib/inbox";

/**
 * GET /api/admin/inbox - every support thread with its writer's identity.
 * Gated by the same INTCP_ADMIN_EMAILS server check as the rest of
 * /admin (requireAdmin): guests 401, signed-in non-admins 403.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const gate = await requireAdmin(request);
  if (!gate.admin) {
    return NextResponse.json(
      { error: gate.error },
      { status: gate.status, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  try {
    const threads = await listAdminThreads();
    const unreadTotal = threads.reduce((sum, t) => sum + t.unreadForViewer, 0);
    return NextResponse.json(
      { status: "ok", threads, unreadTotal },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[admin-inbox] list failed", error);
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}
