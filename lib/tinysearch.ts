import type { ProblemData } from '@/lib/problems';

/**
 * TinySearch integration — server side only.
 *
 * This module is imported by the Route Handler in
 * `app/api/tinysearch/route.ts`. It must never be imported (at runtime)
 * from a client component: the TinyFish API key lives only in the
 * server environment (`TINYFISH_API_KEY`, no `NEXT_PUBLIC_` prefix).
 * Client components may import the *types* below with `import type`,
 * which are erased at build time.
 *
 * TinySearch only — no TinyFetch or any other TinyFish service is used.
 * API reference: GET https://api.search.tinyfish.ai?query=…
 * with header `X-API-Key: $TINYFISH_API_KEY`, returning ranked
 * `{ position, site_name, title, snippet, url }` results.
 */

export interface TinySearchResult {
  title: string;
  snippet: string;
  url: string;
  siteName: string;
  position: number;
}

export type TinySearchApiStatus = 'ok' | 'unconfigured' | 'error' | 'rate_limited';

export interface TinySearchApiResponse {
  status: TinySearchApiStatus;
  query?: string;
  results: TinySearchResult[];
}

export const TINYSEARCH_DEFAULT_ENDPOINT = 'https://api.search.tinyfish.ai';
export const TINYSEARCH_RESULT_LIMIT = 5;

type QueryProblem = Pick<ProblemData, 'title' | 'number' | 'tags' | 'leetcodeUrl'>;

function humanizeLeetCodeSlug(leetcodeUrl: string): string {
  try {
    const segments = new URL(leetcodeUrl).pathname.split('/').filter(Boolean);
    const slug = segments[segments.length - 1] ?? '';
    return slug.replace(/-/g, ' ').trim();
  } catch {
    return '';
  }
}

/**
 * Build a live-web search query from a problem's pattern.
 *
 * intCP titles are paraphrased (e.g. "Target Pair Match" for LeetCode 1),
 * so the query combines the original LeetCode slug name, the intCP title,
 * and the pattern tags, then asks for tutorial/explanation pages.
 * Example result: "two sum Target Pair Match 1 Array Hash Table
 * algorithm tutorial explanation"
 */
export function buildTinySearchQuery(problem: QueryProblem): string {
  const parts: string[] = [];

  const leetcodeName = humanizeLeetCodeSlug(problem.leetcodeUrl);
  if (leetcodeName) parts.push(leetcodeName);
  if (problem.title) parts.push(problem.title);
  if (problem.number) parts.push(String(problem.number));
  for (const tag of problem.tags ?? []) {
    if (tag) parts.push(tag);
  }
  parts.push('algorithm tutorial explanation');

  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const part of parts) {
    const cleaned = part.replace(/\s+/g, ' ').trim();
    const key = cleaned.toLowerCase();
    if (cleaned && !seen.has(key)) {
      seen.add(key);
      deduped.push(cleaned);
    }
  }

  return deduped.join(' ').slice(0, 160).trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function cleanString(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Normalize an upstream TinySearch payload into ranked, de-duplicated
 * { title, snippet, url } results. Upstream order is preserved (it is
 * already ranked). Malformed entries are dropped — never invented.
 */
export function normalizeTinySearchResults(
  payload: unknown,
  limit: number = TINYSEARCH_RESULT_LIMIT,
): TinySearchResult[] {
  if (!isRecord(payload) || !Array.isArray(payload.results)) {
    return [];
  }

  const seenUrls = new Set<string>();
  const results: TinySearchResult[] = [];

  for (const [index, item] of payload.results.entries()) {
    if (!isRecord(item)) continue;

    const title = cleanString(item.title);
    const url = cleanString(item.url);
    if (!title || !url || !isHttpUrl(url) || seenUrls.has(url)) continue;
    seenUrls.add(url);

    const snippet = cleanString(item.snippet);
    const siteName = cleanString(item.site_name);
    const position =
      typeof item.position === 'number' && Number.isFinite(item.position)
        ? item.position
        : index + 1;

    results.push({
      title,
      snippet,
      url,
      siteName: siteName || title,
      position,
    });

    if (results.length >= limit) break;
  }

  return results;
}
