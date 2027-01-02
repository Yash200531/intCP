import { extractClientIp, rateLimitClientIp } from '@/lib/client-ip';

/**
 * POST /api/csp-report — Content-Security-Policy violation sink.
 *
 * The site sends a Report-Only CSP (next.config.ts, `report-to
 * csp-endpoint`). Browsers POST violation reports here in both shapes:
 *   - Reporting API:  { "type": "csp-violation", "body": { ... } }
 *     (a JSON array of these is also possible)
 *   - Legacy report-uri shape: { "csp-report": { ... } }
 *
 * Privacy by construction: we read ONLY the violated/effective directive
 * name, and only when it is on the allowlist below. documentURI,
 * blockedURI, sourceFile, line/column and every other field are never
 * read, stored or logged — so no page URLs or query strings can ever
 * accumulate here. Counts live in memory per app instance (lost on
 * restart) and are echoed to the server log at most once per directive
 * per minute, e.g. `[csp-report] directive=script-src count=12`, which
 * the operator can review with `journalctl -u intcp | grep csp-report`.
 *
 * Abuse hygiene: bodies over 8 KiB are dropped unread (by declared
 * length, then by actual length), malformed JSON is silently ignored,
 * unknown directives are ignored, and each IP may contribute at most
 * 60 reports a minute - every report inside an array batch counts
 * against that budget, not just the request. Every response is a
 * bare 204.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 8 * 1024;
const RATE_WINDOW_MS = 60 * 1000;
const MAX_REPORTS_PER_IP_PER_WINDOW = 60;
const LOG_MIN_INTERVAL_MS = 60 * 1000;

const KNOWN_DIRECTIVES = new Set([
  'base-uri',
  'child-src',
  'connect-src',
  'default-src',
  'font-src',
  'form-action',
  'frame-ancestors',
  'frame-src',
  'img-src',
  'manifest-src',
  'media-src',
  'navigate-to',
  'object-src',
  'prefetch-src',
  'script-src',
  'script-src-attr',
  'script-src-elem',
  'style-src',
  'style-src-attr',
  'style-src-elem',
  'worker-src',
]);

interface DirectiveCount {
  count: number;
  lastLoggedAt: number;
}

const directiveCounts = new Map<string, DirectiveCount>();

interface IpBucket {
  windowStart: number;
  count: number;
}

const ipBuckets = new Map<string, IpBucket>();

function takeReportSlots(ip: string, requested: number): number {
  const now = Date.now();
  for (const [key, bucket] of ipBuckets) {
    if (now - bucket.windowStart >= RATE_WINDOW_MS) ipBuckets.delete(key);
  }
  let bucket = ipBuckets.get(ip);
  if (!bucket) {
    bucket = { windowStart: now, count: 0 };
    ipBuckets.set(ip, bucket);
  }
  const remaining = MAX_REPORTS_PER_IP_PER_WINDOW - bucket.count;
  if (remaining <= 0) return 0;
  const taken = Math.min(requested, remaining);
  bucket.count += taken;
  return taken;
}

function recordDirective(raw: unknown): void {
  if (typeof raw !== 'string') return;
  const directive = raw.trim().toLowerCase().split(/\s+/)[0] ?? '';
  if (!KNOWN_DIRECTIVES.has(directive)) return;
  const now = Date.now();
  const entry = directiveCounts.get(directive) ?? { count: 0, lastLoggedAt: 0 };
  entry.count += 1;
  if (now - entry.lastLoggedAt >= LOG_MIN_INTERVAL_MS) {
    entry.lastLoggedAt = now;
    // Directive names come from the allowlist above: safe to log, and
    // the only data this route ever emits.
    console.info(`[csp-report] directive=${directive} count=${entry.count}`);
  }
  directiveCounts.set(directive, entry);
}

function directiveFromReport(report: unknown): unknown {
  if (!report || typeof report !== 'object') return null;
  const record = report as Record<string, unknown>;
  // Reporting API shape: { type: 'csp-violation', body: { effectiveDirective, ... } }
  const body = record.body;
  if (body && typeof body === 'object') {
    const b = body as Record<string, unknown>;
    const directive = b.effectiveDirective ?? b.violatedDirective;
    if (directive !== undefined) return directive;
  }
  // Legacy shape: { 'csp-report': { 'violated-directive': ..., 'effective-directive': ... } }
  const legacy = record['csp-report'];
  if (legacy && typeof legacy === 'object') {
    const l = legacy as Record<string, unknown>;
    const directive = l['effective-directive'] ?? l['violated-directive'];
    if (directive !== undefined) return directive;
  }
  // Bare body object.
  return record.effectiveDirective ?? record['effective-directive'] ?? record.violatedDirective ?? record['violated-directive'] ?? null;
}

export async function POST(request: Request) {
  const declaredLength = Number(request.headers.get('content-length') ?? '');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return new Response(null, { status: 204 });
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return new Response(null, { status: 204 });
  }
  if (text.length > MAX_BODY_BYTES) {
    return new Response(null, { status: 204 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return new Response(null, { status: 204 });
  }

  // Reporting API batches arrive as an array; plain objects are one report.
  // Every report in the batch spends IP budget, so one 8 KiB array
  // cannot smuggle hundreds of counted reports past the limit.
  const reports = Array.isArray(payload) ? payload : [payload];
  const allowed = takeReportSlots(rateLimitClientIp(extractClientIp(request)) ?? 'unknown', reports.length);
  for (const report of reports.slice(0, allowed)) {
    recordDirective(directiveFromReport(report));
  }

  return new Response(null, { status: 204 });
}
