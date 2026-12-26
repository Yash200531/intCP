import { NextResponse, type NextRequest } from "next/server";
import {
  getCookieSettings,
  getOverview,
  listCampaigns,
  listPendingFlags,
  listUsers,
  listWelcomeHistory,
  newsletterAudience,
  requireAdmin,
} from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const gate = await requireAdmin(request);
  if (!gate.admin) {
    return NextResponse.json({ error: gate.error }, { status: gate.status, headers: { "Cache-Control": "private, no-store" } });
  }
  try {
    const [overview, users, welcome, flags, campaigns, cookieSettings, audience] = await Promise.all([
      getOverview(),
      listUsers(),
      listWelcomeHistory(),
      listPendingFlags(),
      listCampaigns(),
      getCookieSettings(),
      newsletterAudience(),
    ]);
    return NextResponse.json(
      { overview, users, welcome, flags, campaigns, cookieSettings, audienceCount: audience.length },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
