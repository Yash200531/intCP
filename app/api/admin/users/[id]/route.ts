import { NextResponse, type NextRequest } from "next/server";
import {
  AdminActionError,
  adminIpHash,
  blockUser,
  deleteUser,
  originMismatch,
  requireAdmin,
  unblockUser,
} from "@/lib/admin";
import { extractClientIp } from "@/lib/client-ip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const gate = await requireAdmin(request);
  if (!gate.admin) return NextResponse.json({ error: gate.error }, { status: gate.status });
  if (originMismatch(request)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  const { id } = await context.params;
  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const ipHash = adminIpHash(extractClientIp(request));
  try {
    const action = typeof body.action === "string" ? body.action : "";
    if (action === "block") {
      const reason = typeof body.reason === "string" ? body.reason.slice(0, 500) : null;
      const result = await blockUser(gate.admin, id, reason, ipHash);
      return NextResponse.json({ ok: true, action, user: result });
    }
    if (action === "unblock") {
      const result = await unblockUser(gate.admin, id, ipHash);
      return NextResponse.json({ ok: true, action, user: result });
    }
    if (action === "delete") {
      const confirmEmail = typeof body.confirmEmail === "string" ? body.confirmEmail : "";
      const result = await deleteUser(gate.admin, id, confirmEmail, ipHash);
      return NextResponse.json({ ok: true, action, user: result });
    }
    return NextResponse.json({ error: "unknown_action" }, { status: 400 });
  } catch (error) {
    if (error instanceof AdminActionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}
