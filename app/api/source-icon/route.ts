import { NextResponse, type NextRequest } from 'next/server';
import { lookup as dnsLookup } from 'node:dns';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';

/**
 * GET /api/source-icon?origin=<publisher origin>
 *
 * Serves a TinySearch publisher's OWN logo/favicon for the Source Stack
 * marks in Further Reading (components/ExternalResources.tsx). No
 * third-party favicon service is involved and no logo is invented:
 *
 *   1. The link tags the publisher declares on its homepage
 *      (<link rel="icon"> / apple-touch-icon) are parsed and resolved
 *      against the publisher's own pages.
 *   2. Standard root paths are tried next: /favicon.svg, /favicon.ico,
 *      /favicon.png, /apple-touch-icon.png.
 *
 * Anything unusable (404, non-image body, oversized) falls through to
 * the next candidate; if none work the route answers 404 and the UI
 * keeps its publisher-initials fallback for that mark only.
 *
 * SSRF hygiene for this small public proxy:
 * - Only `origin` is accepted (scheme + host, default port only, no
 *   credentials), never a free-form path.
 * - Localhost / *.local / *.internal and private, loopback, link-local
 *   and documentation IP literals are refused, for the initial origin
 *   and for every declared icon URL and redirect target we fetch.
 * - Hostnames are resolved through a validating DNS lookup at connect
 *   time: if ANY answer is a private/loopback/link-local/reserved
 *   address the connection is refused, and the validated address is
 *   the one actually dialed (no resolve-then-fetch TOCTOU gap, and
 *   redirects are re-validated per hop because each hop connects
 *   through the same lookup).
 * - Every fetch is a GET with a short timeout, a hard byte cap, and
 *   the response must sniff as a real raster/SVG image.
 * - Icons are served with CSP `sandbox` + nosniff pinned to the
 *   sniffed content type, so an SVG can never run script in this
 *   origin if someone navigates straight to the route.
 * Results (and "no icon" answers, briefly) are cached in memory and
 * with long Cache-Control, so a publisher homepage is fetched at most
 * once a day per origin from this instance.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const FETCH_TIMEOUT_MS = 4_000;
const PAGE_CAP_BYTES = 512 * 1024;
const ICON_CAP_BYTES = 512 * 1024;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const NEGATIVE_TTL_MS = 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;

interface CacheEntry {
  expiresAt: number;
  body: Buffer | null;
  contentType: string | null;
}

const iconCache = new Map<string, CacheEntry>();

function isPrivateIpv4(host: string): boolean {
  const parts = host.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b, c] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isBlockedHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[/, '').replace(/\]$/, '').replace(/\.$/, '');
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.lan') || host.endsWith('.home')) {
    return true;
  }
  const kind = isIP(host);
  if (kind === 4) return isPrivateIpv4(host);
  if (kind === 6) {
    const h = host.toLowerCase();
    if (h === '::1' || h === '::') return true;
    if (h.startsWith('fe8') || h.startsWith('fe9') || h.startsWith('fea') || h.startsWith('feb')) return true;
    if (h.startsWith('fc') || h.startsWith('fd')) return true;
    // Documentation (2001:db8::/32), discard-only (100::/64) and
    // NAT64 well-known prefix (64:ff9b::/96, embeds an IPv4) refused.
    if (h.startsWith('2001:db8:') || h === '2001:db8::' || h.startsWith('100:') || h.startsWith('64:ff9b:')) return true;
    const mapped = h.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIpv4(mapped[1]);
    // Hex-form v4-mapped (::ffff:7f00:1) and 6to4 (2002:<v4>::/16):
    // decode the embedded IPv4 and apply the same v4 rules.
    const mappedHex = h.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (mappedHex) {
      const hi = parseInt(mappedHex[1], 16);
      const lo = parseInt(mappedHex[2], 16);
      return isPrivateIpv4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    const sixToFour = h.match(/^2002:([0-9a-f]{1,4}):([0-9a-f]{1,4}):/);
    if (sixToFour) {
      const hi = parseInt(sixToFour[1], 16);
      const lo = parseInt(sixToFour[2], 16);
      return isPrivateIpv4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    return false;
  }
  return false;
}

function parsePublicHttpUrl(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  const defaultPort = url.protocol === 'https:' ? '443' : '80';
  if (url.port && url.port !== defaultPort) return null;
  if (isBlockedHost(url.hostname)) return null;
  return url;
}

/**
 * Connect-time DNS validation, used as the `lookup` option of every
 * http/https request below. Resolves ALL addresses for the hostname,
 * refuses the connection when ANY of them is blocked, and hands the
 * first validated address to net.connect - so the address that was
 * checked is the address dialed (no DNS-rebinding TOCTOU window), and
 * every redirect hop is re-validated the same way.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function validatedLookup(hostname: string, options: any, callback: any): void {
  dnsLookup(hostname, { all: true, verbatim: true }, (error, addresses) => {
    if (error || !addresses || addresses.length === 0) {
      callback(error ?? new Error('DNS lookup failed'));
      return;
    }
    for (const entry of addresses) {
      if (isBlockedHost(entry.address)) {
        callback(new Error('Blocked address'));
        return;
      }
    }
    // Node's happy-eyeballs connect passes { all: true } and expects the
    // full validated array back (it then races families itself); a
    // plain single-address lookup expects (address, family).
    if (options && options.all) {
      callback(null, addresses);
    } else {
      const first = addresses[0] as { address: string; family: number };
      callback(null, first.address, first.family);
    }
  });
}

type FetchOnceResult =
  | { redirectTo: string }
  | { body: Buffer; contentType: string };

const MAX_REDIRECTS = 5;

function fetchOnce(
  url: URL,
  accept: string,
  capBytes: number,
): Promise<FetchOnceResult | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: FetchOnceResult | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(deadline);
      resolve(value);
    };
    const transport = url.protocol === 'https:' ? httpsRequest : httpRequest;
    const deadline = setTimeout(() => {
      req.destroy(new Error('fetch deadline exceeded'));
    }, FETCH_TIMEOUT_MS);
    const req = transport(
      url,
      {
        method: 'GET',
        headers: { 'User-Agent': USER_AGENT, Accept: accept, 'Accept-Encoding': 'identity' },
        lookup: validatedLookup,
        timeout: FETCH_TIMEOUT_MS,
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          const location = res.headers.location;
          res.resume();
          if (typeof location !== 'string' || !location) {
            finish(null);
            return;
          }
          try {
            finish({ redirectTo: new URL(location, url).href });
          } catch {
            finish(null);
          }
          return;
        }
        if (status < 200 || status >= 300) {
          res.resume();
          finish(null);
          return;
        }
        const declaredLength = Number(res.headers['content-length'] ?? '');
        if (Number.isFinite(declaredLength) && declaredLength > capBytes) {
          req.destroy();
          finish(null);
          return;
        }
        const chunks: Buffer[] = [];
        let total = 0;
        res.on('data', (chunk: Buffer) => {
          total += chunk.length;
          if (total > capBytes) {
            req.destroy();
            finish(null);
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => {
          finish({
            body: Buffer.concat(chunks, total),
            contentType: String(res.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase(),
          });
        });
        res.on('error', () => finish(null));
      },
    );
    req.on('timeout', () => req.destroy(new Error('fetch socket timeout')));
    req.on('error', () => finish(null));
    req.end();
  });
}

async function fetchLimited(
  url: URL,
  accept: string,
  capBytes: number,
): Promise<{ body: Buffer; contentType: string; finalUrl: URL } | null> {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const result = await fetchOnce(current, accept, capBytes);
    if (!result) return null;
    if ('redirectTo' in result) {
      const next = parsePublicHttpUrl(result.redirectTo);
      if (!next) return null;
      current = next;
      continue;
    }
    return { body: result.body, contentType: result.contentType, finalUrl: current };
  }
  return null;
}

function sniffIconContentType(body: Buffer, declared: string): string | null {
  if (body.length === 0) return null;
  if (body.length >= 8 && body[0] === 0x89 && body[1] === 0x50 && body[2] === 0x4e && body[3] === 0x47) return 'image/png';
  if (body.length >= 3 && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff) return 'image/jpeg';
  if (body.length >= 6 && body.toString('ascii', 0, 6).startsWith('GIF8')) return 'image/gif';
  if (body.length >= 12 && body.toString('ascii', 0, 4) === 'RIFF' && body.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (body.length >= 4 && body[0] === 0 && body[1] === 0 && body[2] === 1 && body[3] === 0) return 'image/x-icon';
  const head = body.toString('utf8', 0, Math.min(body.length, 2048)).trimStart().replace(/^﻿/, '');
  if (head.startsWith('<svg') || ((head.startsWith('<?xml') || head.startsWith('<!DOCTYPE')) && head.includes('<svg'))) {
    return 'image/svg+xml';
  }
  // Some CDNs serve .ico as application/octet-stream; the magic check
  // above already failed, so only trust an explicit image/* type for
  // the formats sniffed here — anything else is not a usable icon.
  void declared;
  return null;
}

/** Declared <link rel=icon…> candidates from a page, best first. */
function declaredIconCandidates(html: string, baseUrl: URL): URL[] {
  const scored: Array<{ url: URL; kind: number; size: number; order: number }> = [];
  const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
  linkTags.forEach((tag, order) => {
    const rel = (tag.match(/\brel\s*=\s*["']([^"']*)["']/i)?.[1] ?? '').toLowerCase();
    const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href || !rel.includes('icon')) return;
    const kind = rel.includes('apple-touch-icon') ? 0 : rel.includes('shortcut') ? 1 : 2;
    const sizesRaw = (tag.match(/\bsizes\s*=\s*["']([^"']*)["']/i)?.[1] ?? '').toLowerCase();
    let size = 0;
    for (const token of sizesRaw.split(/\s+/)) {
      const m = token.match(/^(\d+)x\d+$/);
      if (m) size = Math.max(size, Number(m[1]));
    }
    try {
      const resolved = parsePublicHttpUrl(new URL(href, baseUrl).href);
      if (resolved) scored.push({ url: resolved, kind, size, order });
    } catch {
      // Unparseable href: skip this candidate.
    }
  });
  scored.sort((a, b) => a.kind - b.kind || b.size - a.size || a.order - b.order);
  const seen = new Set<string>();
  const urls: URL[] = [];
  for (const entry of scored) {
    if (seen.has(entry.url.href)) continue;
    seen.add(entry.url.href);
    urls.push(entry.url);
    if (urls.length >= 3) break;
  }
  return urls;
}

function readCache(origin: string): CacheEntry | null {
  const entry = iconCache.get(origin);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    iconCache.delete(origin);
    return null;
  }
  return entry;
}

function writeCache(origin: string, body: Buffer | null, contentType: string | null) {
  for (const [key, entry] of iconCache) {
    if (Date.now() > entry.expiresAt) iconCache.delete(key);
  }
  while (iconCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = iconCache.keys().next().value;
    if (oldest === undefined) break;
    iconCache.delete(oldest);
  }
  iconCache.set(origin, {
    expiresAt: Date.now() + (body ? CACHE_TTL_MS : NEGATIVE_TTL_MS),
    body,
    contentType,
  });
}

function iconResponse(entry: CacheEntry): NextResponse {
  if (!entry.body || !entry.contentType) {
    return new NextResponse(null, {
      status: 404,
      headers: {
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }
  return new NextResponse(new Uint8Array(entry.body), {
    status: 200,
    headers: {
      'Content-Type': entry.contentType,
      'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Referrer-Policy': 'no-referrer',
    },
  });
}

export async function GET(request: NextRequest) {
  const originParam = request.nextUrl.searchParams.get('origin')?.trim() ?? '';
  const originUrl = originParam ? parsePublicHttpUrl(originParam) : null;
  if (!originUrl) {
    return new NextResponse(null, { status: 400, headers: { 'Cache-Control': 'private, no-store' } });
  }
  const origin = originUrl.origin;

  const cached = readCache(origin);
  if (cached) return iconResponse(cached);

  const candidates: URL[] = [];

  // 1) Icons the publisher declares on its own homepage.
  const homepageUrl = new URL('/', origin);
  const page = await fetchLimited(
    homepageUrl,
    'text/html,application/xhtml+xml,image/svg+xml;q=0.9,*/*;q=0.5',
    PAGE_CAP_BYTES,
  );
  if (page && (page.contentType.includes('text/html') || page.contentType.includes('application/xhtml'))) {
    candidates.push(...declaredIconCandidates(page.body.toString('utf8'), page.finalUrl));
  }

  // 2) Standard root paths, in a stable order.
  for (const path of ['/favicon.svg', '/favicon.ico', '/favicon.png', '/apple-touch-icon.png']) {
    candidates.push(new URL(path, origin));
  }

  const seen = new Set<string>();
  for (const candidate of candidates) {
    if (seen.has(candidate.href)) continue;
    seen.add(candidate.href);
    const fetched = await fetchLimited(candidate, 'image/avif,image/webp,image/svg+xml,image/*,*/*;q=0.8', ICON_CAP_BYTES);
    if (!fetched) continue;
    const contentType = sniffIconContentType(fetched.body, fetched.contentType);
    if (!contentType) continue;
    const entry: CacheEntry = { expiresAt: Date.now() + CACHE_TTL_MS, body: fetched.body, contentType };
    writeCache(origin, fetched.body, contentType);
    return iconResponse(entry);
  }

  const miss: CacheEntry = { expiresAt: Date.now() + NEGATIVE_TTL_MS, body: null, contentType: null };
  writeCache(origin, null, null);
  return iconResponse(miss);
}
