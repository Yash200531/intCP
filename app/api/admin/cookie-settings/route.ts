import { NextResponse, type NextRequest } from "next/server";
import {
  AdminActionError,
  adminIpHash,
  getCookieSettings,
  originMismatch,
  requireAdmin,
  saveCookieSettings,
  type CookieSettings,
} from "@/lib/admin";
import { extractClientIp } from "@/lib/client-ip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const gate = await requireAdmin(request);
  if (!gate.admin) return NextResponse.json({ error: gate.error }, { status: gate.status, headers: { "Cache-Control": "private, no-store" } });
  try {
    const cookieSettings = await getCookieSettings();
    return NextResponse.json({ cookieSettings }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const gate = await requireAdmin(request);
  if (!gate.admin) return NextResponse.json({ error: gate.error }, { status: gate.status });
  if (originMismatch(request)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const input: Partial<CookieSettings> = {
    enabled: body.enabled === true,
    title: typeof body.title === "string" ? body.title : undefined,
    message: typeof body.message === "string" ? body.message : undefined,
    acceptLabel: typeof body.acceptLabel === "string" ? body.acceptLabel : undefined,
    essentialLabel: typeof body.essentialLabel === "string" ? body.essentialLabel : undefined,
  };
  try {
    const cookieSettings = await saveCookieSettings(gate.admin, input, adminIpHash(extractClientIp(request)));
    return NextResponse.json({ ok: true, cookieSettings });
  } catch (error) {
    if (error instanceof AdminActionError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("[intcp-admin] cookie settings save failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}
