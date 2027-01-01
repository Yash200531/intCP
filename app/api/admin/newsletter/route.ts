import { NextResponse, type NextRequest } from "next/server";
import {
  AdminActionError,
  adminIpHash,
  createCampaign,
  listCampaigns,
  newsletterAudience,
  isNewsletterEnabled,
  originMismatch,
  requireAdmin,
} from "@/lib/admin";
import { extractClientIp } from "@/lib/client-ip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const gate = await requireAdmin(request);
  if (!gate.admin) return NextResponse.json({ error: gate.error }, { status: gate.status, headers: { "Cache-Control": "private, no-store" } });
  try {
    const [campaigns, audience] = await Promise.all([listCampaigns(), newsletterAudience()]);
    return NextResponse.json(
      { campaigns, audienceCount: audience.length },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const gate = await requireAdmin(request);
  if (!gate.admin) return NextResponse.json({ error: gate.error }, { status: gate.status });
  if (!isNewsletterEnabled()) return NextResponse.json({ error: "feature_disabled" }, { status: 403 });
  if (originMismatch(request)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  try {
    const campaign = await createCampaign(
      gate.admin,
      typeof body.subject === "string" ? body.subject : "",
      typeof body.bodyText === "string" ? body.bodyText : "",
      adminIpHash(extractClientIp(request)),
    );
    return NextResponse.json({ ok: true, campaign }, { status: 201 });
  } catch (error) {
    if (error instanceof AdminActionError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}
