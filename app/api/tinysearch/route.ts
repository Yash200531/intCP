import { NextResponse, type NextRequest } from 'next/server';
import { getProblemBySlug } from '@/lib/problems';
import { extractClientIp, rateLimitClientIp } from '@/lib/client-ip';
import {
  buildTinySearchQuery,
  normalizeTinySearchResults,
  TINYSEARCH_DEFAULT_ENDPOINT,
  TINYSEARCH_RESULT_LIMIT,
  type TinySearchApiResponse,
  type TinySearchResult,
} from '@/lib/tinysearch';

/**
 * GET /api/tinysearch?slug=<problem-slug>
 *
 * Server-side TinySearch proxy for a problem's "Further reading" section.
 *
 * - The TinyFish API key is read ONLY here, from the server environment
 *   variable `TINYFISH_API_KEY`. It is never prefixed with `NEXT_PUBLIC_`,
 *   never sent to the browser, and never returned in a response.
 * - Only slugs of known intCP problems are accepted. There is deliberately
 *   no free-text `q` parameter, so this route cannot be used as an open
 *   proxy that spends the owner's TinySearch quota on arbitrary queries.
 * - Missing key -> 503 { status: "unconfigured", results: [] }
 *   A graceful empty state for the UI; no fake results are ever returned.
 * - Upstream failure / timeout / malformed payload -> 502
 *   { status: "error", results: [] }
 * - Per-IP throttle on upstream-bound requests only: at most 30 cache
 *   misses per minute per client IP (generous for human browsing - there
 *   are only ~59 problem pages and cached answers are served freely);
 *   over the limit -> 429 { status: "rate_limited", results: [] } with a
 *   Retry-After header. The client renders nothing on non-ok statuses,
 *   so throttled readers simply skip Further Reading for that page.
 * - Success -> 200 { status: "ok", query, results: [{title, snippet, url, …}] }
 *
 * `TINYFISH_SEARCH_API_URL` may override the upstream endpoint in the
 * server environment. It exists for local mock-upstream testing and must
 * be left unset (production default) in deployment; any override whose
 * origin is not the expected TinyFish host is refused, so the API key
 * can never be sent to an arbitrary origin.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UPSTREAM_TIMEOUT_MS = 15_000;
// Legit payloads (5 results) are a few KiB; cap the body we are willing
// to buffer and parse so a broken/hostile upstream response cannot
// balloon memory on the VM.
const UPSTREAM_MAX_BYTES = 512 * 1024;
const CACHE_TTL_MS = 60 * 60 * 1000;
// Generous per-IP cap on requests that actually reach the upstream API
// (cache misses). Legit pages are served from the per-slug cache below
// and never count against this; a busy shared NAT (college/school Wi-Fi:
// many readers behind one IP) still gets 30 fresh upstream lookups a
// minute, i.e. 30 distinct problem pages a minute, before a brief 429.
const RATE_WINDOW_MS = 60 * 1000;
const MAX_UPSTREAM_PER_IP_PER_WINDOW = 30;

interface CacheEntry {
  expiresAt: number;
  query: string;
  results: TinySearchResult[];
}

// Per-instance in-memory cache: problem pages are viewed repeatedly, and
// TinySearch answers for a fixed problem query change slowly. This caps
// upstream calls (quota) without any external store.
const resultCache = new Map<string, CacheEntry>();

interface RateBucket {
  windowStart: number;
  count: number;
}

// Per-instance in-memory buckets, same model as resultCache above: the VM
// runs a single app instance, so no shared store is needed. IPs are only
// held in memory as Map keys for the current window - never logged or
// persisted (the DB guard in lib/auth-guard.ts likewise stores only a
// salted hash).
const upstreamBuckets = new Map<string, RateBucket>();

function takeUpstreamSlot(ip: string): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  // Drop expired buckets opportunistically; the set is one entry per
  // active client IP, so this stays tiny.
  for (const [key, bucket] of upstreamBuckets) {
    if (now - bucket.windowStart >= RATE_WINDOW_MS) upstreamBuckets.delete(key);
  }
  let bucket = upstreamBuckets.get(ip);
  if (!bucket) {
    bucket = { windowStart: now, count: 0 };
    upstreamBuckets.set(ip, bucket);
  }
  if (bucket.count >= MAX_UPSTREAM_PER_IP_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((bucket.windowStart + RATE_WINDOW_MS - now) / 1000),
      ),
    };
  }
  bucket.count += 1;
  return { allowed: true };
}

function jsonResponse(body: TinySearchApiResponse, status: number, extraHeaders?: Record<string, string>) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store', ...extraHeaders },
  });
}

function readCached(slug: string): CacheEntry | null {
  const entry = resultCache.get(slug);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    resultCache.delete(slug);
    return null;
  }
  return entry;
}

function writeCache(slug: string, query: string, results: TinySearchResult[]) {
  // Drop expired entries opportunistically; the problem set is small.
  for (const [key, entry] of resultCache) {
    if (Date.now() > entry.expiresAt) resultCache.delete(key);
  }
  resultCache.set(slug, { expiresAt: Date.now() + CACHE_TTL_MS, query, results });
}

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get('slug')?.trim() ?? '';

  if (!slug || slug.length > 100 || !/^[a-z0-9-]+$/.test(slug)) {
    return jsonResponse({ status: 'error', results: [] }, 400);
  }

  const problem = getProblemBySlug(slug);
  if (!problem) {
    return jsonResponse({ status: 'error', results: [] }, 404);
  }

  const cached = readCached(slug);
  if (cached) {
    return jsonResponse(
      { status: 'ok', query: cached.query, results: cached.results },
      200,
    );
  }

  const apiKey = process.env.TINYFISH_API_KEY?.trim();
  if (!apiKey) {
    // Not configured yet: graceful empty state, no fake results.
    return jsonResponse({ status: 'unconfigured', results: [] }, 503);
  }

  const query = buildTinySearchQuery(problem);
  if (!query) {
    return jsonResponse({ status: 'error', results: [] }, 502);
  }

  let upstreamUrl: URL;
  try {
    upstreamUrl = new URL(
      process.env.TINYFISH_SEARCH_API_URL?.trim() || TINYSEARCH_DEFAULT_ENDPOINT,
    );
  } catch {
    return jsonResponse({ status: 'error', results: [] }, 502);
  }
  // Host allowlist: the env override exists for local testing, but the
  // TinyFish API key must only ever be sent to the expected upstream
  // host — never to an arbitrary origin from the environment.
  if (upstreamUrl.origin !== new URL(TINYSEARCH_DEFAULT_ENDPOINT).origin) {
    return jsonResponse({ status: 'error', results: [] }, 502);
  }
  upstreamUrl.searchParams.set('query', query);

  // Throttle only now: slug validated, problem known, cache missed, key
  // configured and upstream host allowlisted - i.e. this request is about
  // to cost upstream quota. Cached answers above never reach here.
  const slot = takeUpstreamSlot(rateLimitClientIp(extractClientIp(request)) ?? 'unknown');
  if (!slot.allowed) {
    return jsonResponse({ status: 'rate_limited', results: [] }, 429, {
      'Retry-After': String(slot.retryAfterSeconds),
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const upstream = await fetch(upstreamUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-API-Key': apiKey,
      },
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!upstream.ok) {
      return jsonResponse({ status: 'error', results: [] }, 502);
    }

    const declaredLength = Number(upstream.headers.get('content-length') ?? '');
    if (Number.isFinite(declaredLength) && declaredLength > UPSTREAM_MAX_BYTES) {
      return jsonResponse({ status: 'error', results: [] }, 502);
    }
    const text = await upstream.text();
    if (text.length > UPSTREAM_MAX_BYTES) {
      return jsonResponse({ status: 'error', results: [] }, 502);
    }
    let payload: unknown = null;
    try {
      payload = JSON.parse(text);
    } catch {
      return jsonResponse({ status: 'error', results: [] }, 502);
    }
    const results = normalizeTinySearchResults(payload, TINYSEARCH_RESULT_LIMIT);

    writeCache(slug, query, results);
    return jsonResponse({ status: 'ok', query, results }, 200);
  } catch {
    // Network error, abort/timeout, or unreadable body: report a clean
    // upstream error instead of inventing results.
    return jsonResponse({ status: 'error', results: [] }, 502);
  } finally {
    clearTimeout(timeout);
  }
}
