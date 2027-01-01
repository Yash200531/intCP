import { NextResponse, type NextRequest } from "next/server";
import { originMismatch } from "@/lib/admin";
import { issueVerifyPollToken } from "@/lib/verify-poll";

/**
 * POST /api/verify-poll/issue { email }
 *
 * Called once by the signup tab right after a successful sign-up.
 * Returns { token } - a real signed poll token only for a just-created
 * unverified account, an indistinguishable fake otherwise (see
 * lib/verify-poll.ts). The client stores it in sessionStorage only.
 * No account is created or changed here, and no mail is sent.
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
    return jsonNoStore({ token: null }, 403);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ token: null }, 400);
  }
  const email = (body as { email?: unknown } | null)?.email;
  const token = await issueVerifyPollToken(request, email);
  return jsonNoStore({ token });
}
