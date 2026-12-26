import { NextResponse } from "next/server";
import { getCookieSettings } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public banner settings only. Never returns who saved them. */
export async function GET() {
  try {
    const s = await getCookieSettings();
    return NextResponse.json(
      { enabled: s.enabled, title: s.title, message: s.message, acceptLabel: s.acceptLabel, essentialLabel: s.essentialLabel },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { enabled: false, title: "", message: "", acceptLabel: "Accept all", essentialLabel: "Essential only" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
