import { NextResponse, type NextRequest } from "next/server";
import { adminIpHash, originMismatch, requireAdmin, writeAdminAudit } from "@/lib/admin";
import { extractClientIp } from "@/lib/client-ip";
import {
  clearThreadHistory,
  deleteResolvedThread,
  getAdminThread,
  postAdminReply,
  setThreadStatus,
  SupportError,
} from "@/lib/inbox";

/**
 * GET  /api/admin/inbox/[id] - full thread. Pure read: it never moves
 *   the admin read marker.
 * POST /api/admin/inbox/[id] { action: "mark_read" } - mark the thread
 *   read for the admin side (the client sends this after opening it).
 * POST /api/admin/inbox/[id] { body } - admin reply (emails the user).
 * POST /api/admin/inbox/[id] { action: "resolve" | "reopen" |
 *   "investigating" } - status (resolve emails the owner).
 * POST /api/admin/inbox/[id] { action: "clear_history" } - resolved only:
 *   removes messages, keeps the thread shell, status and rating.
 * POST /api/admin/inbox/[id] { action: "delete_thread" } - resolved only:
 *   removes the thread, its messages and its rating entirely.
 *
 * Same INTCP_ADMIN_EMAILS gate as the rest of /admin, plus the admin
 * origin check on writes, exactly like the other admin POST routes.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const gate = await requireAdmin(request);
  if (!gate.admin) {
    return NextResponse.json(
      { error: gate.error },
      { status: gate.status, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const { id } = await context.params;
  try {
    const thread = await getAdminThread(id, { markRead: false });
    if (!thread) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json(
      { status: "ok", thread },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[admin-inbox] thread load failed", error);
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const gate = await requireAdmin(request);
  if (!gate.admin) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  if (originMismatch(request)) {
    return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  }
  const { id } = await context.params;
  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  try {
    const action = typeof body.action === "string" ? body.action : "";
    const statusByAction: Record<string, "open" | "investigating" | "resolved"> = {
      resolve: "resolved",
      reopen: "open",
      investigating: "investigating",
      open: "open",
    };
    const ipHash = adminIpHash(extractClientIp(request));
    if (action === "mark_read") {
      const thread = await getAdminThread(id, { markRead: true });
      if (!thread) return NextResponse.json({ error: "not_found" }, { status: 404 });
      return NextResponse.json(
        { status: "ok", thread },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (action in statusByAction) {
      const thread = await setThreadStatus(id, statusByAction[action]);
      if (!thread) return NextResponse.json({ error: "not_found" }, { status: 404 });
      try {
        await writeAdminAudit(gate.admin, "support_status_changed", {}, ipHash, `${id}:${action}`);
      } catch (error) {
        console.error("[admin-inbox] audit write failed", error);
      }
      return NextResponse.json({ status: "ok", thread });
    }
    if (action === "clear_history" || action === "clear-history" || action === "clear") {
      const thread = await clearThreadHistory(id);
      if (!thread) return NextResponse.json({ error: "not_found" }, { status: 404 });
      try {
        await writeAdminAudit(gate.admin, "support_history_cleared", {}, adminIpHash(extractClientIp(request)), id);
      } catch (error) {
        console.error("[admin-inbox] audit write failed", error);
      }
      return NextResponse.json({ status: "ok", thread });
    }
    if (action === "delete_thread" || action === "delete-thread" || action === "delete") {
      const deleted = await deleteResolvedThread(id);
      if (!deleted) return NextResponse.json({ error: "not_found" }, { status: 404 });
      try {
        await writeAdminAudit(gate.admin, "support_thread_deleted", {}, adminIpHash(extractClientIp(request)), id);
      } catch (error) {
        console.error("[admin-inbox] audit write failed", error);
      }
      return NextResponse.json({ status: "ok", deleted: true, id });
    }
    if (action) return NextResponse.json({ error: "unknown_action" }, { status: 400 });
    const thread = await postAdminReply(
      { id: gate.admin.id, name: gate.admin.name, email: gate.admin.email, username: null, displayUsername: null },
      id,
      body.body,
    );
    if (!thread) return NextResponse.json({ error: "not_found" }, { status: 404 });
    try {
      await writeAdminAudit(gate.admin, "support_reply_sent", {}, ipHash, id);
    } catch (error) {
      console.error("[admin-inbox] audit write failed", error);
    }
    return NextResponse.json(
      { status: "ok", thread },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof SupportError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[admin-inbox] write failed", error);
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}
