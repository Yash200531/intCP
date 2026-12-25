import { createHash } from "node:crypto";

/**
 * Client-IP extraction + hashing shared by the mail guard
 * (lib/mail.ts) and the Phase 5 auth guard (lib/auth-guard.ts).
 *
 * Production traffic arrives via Caddy (the single trusted proxy on
 * the same host), which appends the real client IP as the last
 * X-Forwarded-For entry, so the last entry is used rather than the
 * spoofable first one. Returns null when nothing usable is present.
 * Only the salted SHA-256 hash is ever stored - never a plain IP.
 */
export function extractClientIp(request?: Request | null): string | null {
  const headers = request?.headers;
  if (!headers) return null;
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((part) => part.trim()).filter(Boolean);
    const last = parts[parts.length - 1];
    if (last && /^[0-9A-Za-z.:[\]]+$/.test(last) && !(last.length > 45)) {
      return last.toLowerCase();
    }
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp && /^[0-9A-Za-z.:[\]]+$/.test(realIp) && !(realIp.length > 45)) {
    return realIp.toLowerCase();
  }
  return null;
}

export function hashIp(ip: string | null): string {
  const salt = process.env.BETTER_AUTH_SECRET ?? "";
  return createHash("sha256").update(salt + ":" + (ip ?? "unknown")).digest("hex");
}
