import { NextResponse } from "next/server";
import { DEFAULT_ANNOUNCEMENT_ITEMS, DEFAULT_ANNOUNCEMENT_WELCOME, getAnnouncementSettings } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public footer announcement settings only. Never returns who saved them. */
export async function GET() {
  try {
    const s = await getAnnouncementSettings();
    return NextResponse.json(
      { enabled: s.enabled, welcomeText: s.welcomeText, announcements: s.announcements, updatedAt: s.updatedAt },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { enabled: true, welcomeText: DEFAULT_ANNOUNCEMENT_WELCOME, announcements: DEFAULT_ANNOUNCEMENT_ITEMS, updatedAt: null },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
