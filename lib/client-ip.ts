import { createHash } from "node:crypto";
import { isIP } from "node:net";

/**
 * Client-IP extraction, canonicalization and hashing shared by the
 * mail guard (lib/mail.ts), the auth guard (lib/auth-guard.ts),
 * admin audit (lib/admin.ts), verify-poll and the tinysearch/CSP
 * slots.
 *
 * Trusted source: cf-connecting-ip ONLY, validated as a bare IPv4 or
 * IPv6 address (node:net isIP; a bracketed IPv6 literal is unwrapped
 * first). x-forwarded-for and x-real-ip are NEVER read: both are
 * client-spoofable, and behind Cloudflare the last XFF hop is a
 * Cloudflare edge IP, not the visitor. A missing or invalid
 * cf-connecting-ip yields null with NO fallthrough to any other
 * header - a garbage CF value must not silently downgrade trust to a
 * spoofable fallback.
 *
 * Trust precondition: format validation is not peer authentication.
 * cf-connecting-ip is trustworthy only because the production path
 * forces traffic through the Cloudflare edge (tunnel / CF-restricted
 * origin) which sets/overwrites it. A caller who can reach the origin
 * directly can forge a format-valid cf-connecting-ip until public
 * origin ports are closed (R2 Phase 3); this extractor must therefore
 * ship alongside that boundary, not as a standalone fix on a publicly
 * reachable origin.
 *
 * Two identities, deliberately distinct:
 * - Audit identity: the canonical FULL address (equivalent IPv6
 *   spellings converge to the expanded lowercase form; IPv4-mapped
 *   IPv6 ::ffff:a.b.c.d converges to the plain IPv4), hashed by
 *   hashIp(). Used only for audit attribution (admin audit log).
 * - Rate-limit identity: the consistent bucket Better Auth's built-in
 *   limiter uses - IPv4 as-is, IPv6 collapsed to its /64 network
 *   (first four groups kept, the rest zeroed, expanded form;
 *   IPv4-mapped already converged to IPv4) - hashed by
 *   hashRateLimitIp(). Used by every custom rate limit, so a caller
 *   rotating addresses inside one /64 shares one bucket in both
 *   layers, and equivalent spellings can never split a bucket.
 * hashIp(null) / hashRateLimitIp(null) map to the shared "unknown"
 * bucket in their own domain, so every consumer degrades fail-closed
 * the same way when no trusted IP exists. Only salted SHA-256 hashes
 * are ever stored by these guards - never a plain IP. (Better Auth
 * itself stores its normalized IP raw in session.ipAddress; see
 * lib/auth.ts and the R2 review C5 inventory.)
 *
 * Legacy transition (dual-read, removal scheduled separately): rows
 * written before this package stored ONE hash -
 * sha256(salt + ":" + rawIp) - from an extractor that trusted the
 * cf-connecting-ip header's raw spelling and fell back to other
 * forwarded headers. legacyExtractClientIp() / legacyHashIp() below
 * reproduce ONLY that old cf-connecting-ip branch (trim, old regex,
 * length <= 45, lowercase, no canonicalization, brackets kept) so
 * matching reads can still find those rows during the transition
 * window. The old fallback headers are intentionally NOT reproduced:
 * legacy matching must never restore trust in spoofable headers, so
 * rows historically written from a fallback can never match again
 * (bounded by the <= 24h reader windows). Legacy hashes are used
 * ONLY as extra match keys on reads; every write stores the new
 * domain-separated hashes above.
 */
export function extractClientIp(request?: Request | null): string | null {
  const headers = request?.headers;
  if (!headers) return null;
  const raw = headers.get("cf-connecting-ip")?.trim();
  if (!raw) return null;
  const candidate =
    raw.startsWith("[") && raw.endsWith("]") ? raw.slice(1, -1).trim() : raw;
  // Scoped IPv6 zone identifiers (fe80::1%eth0, fe80::1%25eth0) are
  // rejected outright: node:net isIP() accepts them, but a zone suffix
  // is a local-interface scope, never a genuine client identity, and
  // accepting it would split one address across spellings/scopes.
  if (!candidate || candidate.includes("%") || !isIP(candidate)) return null;
  return canonicalClientIp(candidate);
}

function expandIPv6Groups(ipv6: string): string[] {
  let working = ipv6;
  const tailStart = working.lastIndexOf(":") + 1;
  const tail = working.slice(tailStart);
  if (isIP(tail) === 4) {
    const [a = 0, b = 0, c = 0, d = 0] = tail.split(".").map(Number);
    const high = ((a << 8) | b).toString(16);
    const low = ((c << 8) | d).toString(16);
    working = `${working.slice(0, tailStart)}${high}:${low}`;
  }
  if (working.includes("::")) {
    const sides = working.split("::");
    const left = sides[0] ? sides[0].split(":") : [];
    const right = sides[1] ? sides[1].split(":") : [];
    const missing = 8 - left.length - right.length;
    if (missing < 0) return [];
    return [
      ...left.map((g) => g.padStart(4, "0")),
      ...Array(missing).fill("0000"),
      ...right.map((g) => g.padStart(4, "0")),
    ].map((g) => g.toLowerCase());
  }
  return working.split(":").map((g) => g.padStart(4, "0").toLowerCase());
}

function ipv4FromMapped(groups: string[]): string | null {
  if (groups.length !== 8) return null;
  const head = ["0000", "0000", "0000", "0000", "0000", "ffff"];
  if (!head.every((g, i) => groups[i] === g)) return null;
  const hi = parseInt(groups[6] ?? "0", 16);
  const lo = parseInt(groups[7] ?? "0", 16);
  return `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
}

/**
 * Canonical full form of a validated address: IPv4 unchanged
 * (lowercased), IPv4-mapped IPv6 converged to IPv4, other IPv6 in
 * expanded lowercase form so every equivalent spelling is identical.
 * Returns null for anything that is not a bare valid IP.
 */
export function canonicalClientIp(ip: string): string | null {
  const candidate = ip.trim().toLowerCase();
  // Zone identifiers (%eth0 / %25eth0) rejected here too so direct
  // hashIp()/rateLimitClientIp() callers cannot smuggle them past
  // extractClientIp(); node:net isIP() alone would accept them.
  if (candidate.includes("%")) return null;
  const family = isIP(candidate);
  if (family === 4) return candidate;
  if (family !== 6) return null;
  const groups = expandIPv6Groups(candidate);
  if (groups.length !== 8) return null;
  return ipv4FromMapped(groups) ?? groups.join(":");
}

/**
 * Rate-limit bucket aligned with Better Auth's normalizeIP default
 * (ipv6Subnet 64): IPv4 as-is; IPv6 collapsed to the /64 network in
 * expanded form; null stays null (callers pool it as "unknown").
 * Input should be an extractClientIp() result, but any valid bare IP
 * is canonicalized first so equivalent spellings share a bucket.
 */
export function rateLimitClientIp(ip: string | null): string | null {
  if (!ip) return null;
  const canonical = canonicalClientIp(ip);
  if (!canonical) return null;
  // Exact loopback literals are Better Auth trusted proxies: its
  // resolver strips them and resolves to null (shared no-trusted-ip
  // bucket). Mirror that here so both layers pool them identically;
  // audit identity (hashIp) still distinguishes them.
  if (canonical === "127.0.0.1" || canonical === "0000:0000:0000:0000:0000:0000:0000:0001") {
    return null;
  }
  if (isIP(canonical) === 4) return canonical;
  const groups = canonical.split(":");
  return [...groups.slice(0, 4), "0000", "0000", "0000", "0000"].join(":");
}

export function hashIp(ip: string | null): string {
  const salt = process.env.BETTER_AUTH_SECRET ?? "";
  const canonical = ip ? canonicalClientIp(ip) : null;
  return createHash("sha256")
    .update(salt + ":ip-audit:" + (canonical ?? "unknown"))
    .digest("hex");
}

export function hashRateLimitIp(ip: string | null): string {
  const salt = process.env.BETTER_AUTH_SECRET ?? "";
  const bucket = rateLimitClientIp(ip) ?? "unknown";
  return createHash("sha256")
    .update(salt + ":ip-rate:" + bucket)
    .digest("hex");
}

/**
 * Pre-R2 cf-connecting-ip extraction, replicated ONLY from the old
 * HEAD branch: trimmed value, old character regex, max length 45,
 * lowercased, returned exactly as presented (no canonicalization;
 * a bracketed IPv6 literal keeps its brackets just as the old code
 * kept them). Anything else - including a request whose only
 * forwarded headers are fallback headers - yields null, exactly
 * pooling as "unknown" under legacyHashIp(). Scoped zone forms
 * contain "%", which the old regex already excluded, so they pool
 * as unknown here too.
 */
export function legacyExtractClientIp(request?: Request | null): string | null {
  const headers = request?.headers;
  if (!headers) return null;
  const connecting = headers.get("cf-connecting-ip")?.trim();
  if (connecting && /^[0-9A-Za-z.:[\]]+$/.test(connecting) && !(connecting.length > 45)) {
    return connecting.toLowerCase();
  }
  return null;
}

/**
 * Pre-R2 single-domain hash: sha256(salt + ":" + (ip ?? "unknown")).
 * Match-key ONLY for transition reads (see the file header); never
 * used for new writes.
 */
export function legacyHashIp(ip: string | null): string {
  const salt = process.env.BETTER_AUTH_SECRET ?? "";
  return createHash("sha256")
    .update(salt + ":" + (ip ?? "unknown"))
    .digest("hex");
}
