import { NextResponse, type NextRequest } from "next/server";
import { AdminActionError, adminIpHash, isNewsletterEnabled, originMismatch, requireAdmin, sendCampaign } from "@/lib/admin";
import { extractClientIp } from "@/lib/client-ip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const gate = await requireAdmin(request);
  if (!gate.admin) return NextResponse.json({ error: gate.error }, { status: gate.status });
  if (!isNewsletterEnabled()) return NextResponse.json({ error: "feature_disabled" }, { status: 403 });
  if (originMismatch(request)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  const { id } = await context.params;
  try {
    const campaign = await sendCampaign(gate.admin, id, adminIpHash(extractClientIp(request)));
    return NextResponse.json({ ok: true, campaign });
  } catch (error) {
    if (error instanceof AdminActionError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}
