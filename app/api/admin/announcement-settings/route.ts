import { NextResponse, type NextRequest } from "next/server";
import {
  AdminActionError,
  adminIpHash,
  getAnnouncementSettings,
  originMismatch,
  requireAdmin,
  saveAnnouncementSettings,
  type AnnouncementSettings,
} from "@/lib/admin";
import { extractClientIp } from "@/lib/client-ip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const gate = await requireAdmin(request);
  if (!gate.admin) return NextResponse.json({ error: gate.error }, { status: gate.status, headers: { "Cache-Control": "private, no-store" } });
  try {
    const announcementSettings = await getAnnouncementSettings();
    return NextResponse.json({ announcementSettings }, { headers: { "Cache-Control": "private, no-store" } });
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
  const input: Partial<AnnouncementSettings> = {
    enabled: body.enabled === true,
    welcomeText: typeof body.welcomeText === "string" ? body.welcomeText : undefined,
    // Strings (legacy) or { text, href } items; saveAnnouncementSettings
    // re-validates text and allowlists href to /manim | /playground.
    announcements: Array.isArray(body.announcements)
      ? (body.announcements.filter(
          (m): m is string | AnnouncementSettings["announcements"][number] =>
            typeof m === "string" || (m !== null && typeof m === "object" && !Array.isArray(m)),
        ) as AnnouncementSettings["announcements"])
      : undefined,
  };
  try {
    const announcementSettings = await saveAnnouncementSettings(gate.admin, input, adminIpHash(extractClientIp(request)));
    return NextResponse.json({ ok: true, announcementSettings });
  } catch (error) {
    if (error instanceof AdminActionError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("[intcp-admin] announcement settings save failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}
