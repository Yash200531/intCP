import { createHash } from "node:crypto";

/**
 * Client-IP extraction + hashing shared by the mail guard
 * (lib/mail.ts) and the Phase 5 auth guard (lib/auth-guard.ts).
 *
 * Production traffic arrives via Cloudflare then Caddy, so
 * cf-connecting-ip (the real visitor IP Cloudflare sets) is preferred;
 * the last X-Forwarded-For entry is only a fallback (behind Cloudflare
 * it is an edge IP, not the visitor). Returns null when nothing usable
 * is present. Only the salted SHA-256 hash is ever stored - never a
 * plain IP.
 */
export function extractClientIp(request?: Request | null): string | null {
  const headers = request?.headers;
  if (!headers) return null;
  const connecting = headers.get("cf-connecting-ip")?.trim();
  if (connecting && /^[0-9A-Za-z.:[\]]+$/.test(connecting) && !(connecting.length > 45)) {
    return connecting.toLowerCase();
  }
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
