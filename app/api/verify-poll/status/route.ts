import { NextResponse, type NextRequest } from "next/server";
import { originMismatch } from "@/lib/admin";
import { verifyPollStatus } from "@/lib/verify-poll";

/**
 * POST /api/verify-poll/status { token }
 *
 * Polled by the verify-email page (with the session check first).
 * Always answers the same shape: { verified: boolean }. Fake,
 * tampered, expired or malformed tokens - and any failure - read
 * { verified: false }; only a real signed token whose address is now
 * verified reads true. There is deliberately no email-only lookup
 * here, so this cannot be used to probe whether an address has an
 * account. See lib/verify-poll.ts.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonNoStore(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(request: NextRequest) {
  if (originMismatch(request)) {
    return jsonNoStore({ verified: false });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ verified: false });
  }
  const token = (body as { token?: unknown } | null)?.token;
  const verified = await verifyPollStatus(request, token);
  return jsonNoStore({ verified });
}
