import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";

/**
 * GET /api/health
 *
 * Health probe for the public status page (Uptime Kuma on the VM probes
 * this every few minutes). It answers exactly one question: can the app
 * reach PostgreSQL right now?
 *
 * - Healthy: 200 { "status": "ok" }
 * - Database unreachable (or DATABASE_URL missing): 503 { "status": "down" }
 *
 * Privacy by construction: the only information ever returned is ok/down.
 * No connection details, error text, versions or timings leave the server,
 * and failures are logged with the database error code only — never the
 * error object, which can carry connection details.
 *
 * The pool's connectionTimeoutMillis (5s in lib/db.ts) bounds how long a
 * dead database can stall a check; the status monitor's own timeout is
 * the outer bound. `force-dynamic` plus `Cache-Control: no-store` keep
 * Cloudflare and any other cache from serving a stale result.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function healthResponse(status: "ok" | "down", httpStatus: 200 | 503) {
  return NextResponse.json(
    { status },
    {
      status: httpStatus,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export async function GET() {
  if (!process.env.DATABASE_URL) {
    console.error("[health] database check failed code=missing_database_url");
    return healthResponse("down", 503);
  }

  const client = await dbPool.connect().catch(() => null);
  if (!client) {
    console.error("[health] database check failed code=connect_failed");
    return healthResponse("down", 503);
  }

  try {
    await client.query("SELECT 1");
    return healthResponse("ok", 200);
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error && typeof error.code === "string"
        ? error.code
        : "unknown";
    console.error(`[health] database check failed code=${code}`);
    return healthResponse("down", 503);
  } finally {
    client.release();
  }
}
