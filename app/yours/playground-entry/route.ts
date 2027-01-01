import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import {
  PLAYGROUND_DESTINATION,
  PLAYGROUND_ENTER_PATH,
  PLAYGROUND_ENTRY_COOKIE,
  PLAYGROUND_NAV_COOKIE,
} from "@/lib/playground-entry-path";
import {
  PLAYGROUND_ENTRY_MAX_AGE_SECONDS,
  PLAYGROUND_NAV_MAX_AGE_SECONDS,
  signPlaygroundEntry,
  signPlaygroundNav,
} from "@/lib/playground-entry";

/**
 * GET /yours/playground-entry — the only door into /playground.
 *
 * Every in-site Playground button links here (plain anchor or
 * prefetch-disabled Link). Flow:
 * - Router prefetch must never mint a pass, so a prefetch request
 *   just lands back on /yours with no cookie set.
 * - No login session: bounce to /login?next= *   /yours/playground-entry, so after sign-in the user returns here,
 *   gets the pass, and lands in the playground.
 * - Signed in: mint the signed entry pass (lib/playground-entry.ts)
 *   bound to this user + this session, set it as an httpOnly cookie
 *   scoped to Path=/playground, and redirect to plain /playground.
 *   The URL carries nothing secret; each browser profile needs its
 *   own session and its own click here.
 *
 * Session lookup fails closed (same idiom as app/api/saved): any
 * error reads as signed-out. If signing is impossible (no server
 * secret configured) the gate stays shut and /playground shows 419.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function siteOrigin(request: NextRequest): string {
  // Behind the VM proxy request.url carries the internal origin
  // (localhost), so redirects must be built on the canonical site
  // URL from the server env (same idiom as lib/mail.ts). Falling
  // back to request.url is only a last resort for local dev.
  const configured = process.env.BETTER_AUTH_URL?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // fall through to the request origin
    }
  }
  try {
    return new URL(request.url).origin;
  } catch {
    return "https://intcp.online";
  }
}

function redirectTo(request: NextRequest, path: string): NextResponse {
  const response = NextResponse.redirect(new URL(path, siteOrigin(request)));
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET(request: NextRequest) {
  if (request.headers.get("next-router-prefetch") === "1") {
    return redirectTo(request, "/yours");
  }

  let userId: string | null = null;
  let sessionId: string | null = null;
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    userId = session?.user?.id ?? null;
    const rawSessionId = session?.session?.id;
    sessionId = rawSessionId ? String(rawSessionId) : null;
  } catch {
    userId = null;
    sessionId = null;
  }

  if (!userId || !sessionId) {
    return redirectTo(request, "/login?next=%2Fyours%2Fplayground-entry");
  }

  const token = signPlaygroundEntry(userId, sessionId);
  const navToken = signPlaygroundNav(userId, sessionId);
  if (!token || !navToken) {
    // Gate stays shut: /playground shows 419 without a valid pass.
    return redirectTo(request, PLAYGROUND_DESTINATION);
  }

  // Land on the enter hop, not straight on /playground: it consumes
  // the 120s nav pass, marks this tab (sessionStorage), then does a
  // full replace navigation to /playground — so a later typed or
  // bookmarked /playground in any tab reads as direct and gets 419,
  // even though this 7-day entry pass is present in the browser.
  const response = redirectTo(request, PLAYGROUND_ENTER_PATH);
  response.cookies.set(PLAYGROUND_ENTRY_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: PLAYGROUND_DESTINATION,
    maxAge: PLAYGROUND_ENTRY_MAX_AGE_SECONDS,
  });
  response.cookies.set(PLAYGROUND_NAV_COOKIE, navToken, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: PLAYGROUND_NAV_MAX_AGE_SECONDS,
  });
  return response;
}
