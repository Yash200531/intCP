/**
 * Secure-session sync between /yours (the live Yours page, also served
 * at the /yours1 alias) and the full-code playground in another tab.
 *
 * Every read, write and broadcast is scoped to the signed-in user's id
 * (`scope`, supplied by the server session on both pages and matched
 * against the client session): storage keys, the BroadcastChannel name
 * and the payloads themselves all carry that scope, and payloads whose
 * scope does not match are ignored. With no valid scope — signed out,
 * or a different account now signed in — sync is fully disabled: reads
 * return null and writes/broadcasts are no-ops. So a draft or result
 * saved by one account in this browser can never surface in another
 * account's /yours or playground tab, even after logout + login as
 * someone else. (This is browser-local isolation between accounts on
 * one device, on top of the server-side session gates on both pages;
 * nothing here is a server session and no code/output leaves the device.)
 *
 * /yours publishes the slug of whichever problem is open; the playground
 * tab imports that problem's template (resuming any saved draft for it),
 * keeps draft code/input in localStorage per slug, and — only on a
 * successful run — saves the output back under a per-slug result key.
 * /yours reads that result key and listens for storage / BroadcastChannel
 * updates, so the saved run appears in the /yours tab without a reload.
 *
 * The pre-session-scoping unscoped pilot keys are deliberately NOT read
 * or migrated: they carry no account, so trusting them would break the
 * isolation above.
 */

export type SyncScope = string;

function normalizeScope(scope?: string | null): string | null {
  if (!scope) return null;
  const trimmed = scope.trim();
  return trimmed && trimmed.length <= 200 ? trimmed : null;
}

function scopePart(scope: string): string {
  return encodeURIComponent(scope);
}

export function yoursOpenKey(scope?: string | null): string | null {
  const s = normalizeScope(scope);
  return s ? `intcp:yours-open:${scopePart(s)}` : null;
}

export function yoursSyncChannel(scope?: string | null): string | null {
  const s = normalizeScope(scope);
  return s ? `intcp-yours-sync:${scopePart(s)}` : null;
}

export function playgroundResultPrefix(scope?: string | null): string | null {
  const s = normalizeScope(scope);
  return s ? `intcp:playground-result:${scopePart(s)}:` : null;
}

export function playgroundResultKey(
  scope?: string | null,
  slug?: string | null,
): string | null {
  const prefix = playgroundResultPrefix(scope);
  return prefix && slug ? `${prefix}${slug}` : null;
}

export function playgroundDraftKey(
  scope?: string | null,
  slug?: string | null,
): string | null {
  const s = normalizeScope(scope);
  return s && slug ? `intcp:playground-draft:${scopePart(s)}:${slug}` : null;
}

export interface YoursOpenMessage {
  scope: string;
  slug: string;
  at: number;
}

export interface PlaygroundSyncDraft {
  scope: string;
  slug: string;
  code: string;
  input: string;
  at: number;
}

export interface PlaygroundSyncResult {
  scope: string;
  slug: string;
  output: string;
  input: string;
  elapsedMs?: number;
  runAt: number;
}

export type YoursSyncMessage =
  | { type: 'open'; scope: string; slug: string; at: number }
  | { type: 'draft'; draft: PlaygroundSyncDraft }
  | { type: 'result'; result: PlaygroundSyncResult };

function readJson(key: string | null): unknown {
  if (!key) return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string | null, value: unknown): void {
  if (!key) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full/blocked: sync is a convenience, never a hard failure.
  }
}

export function readYoursOpen(scope?: string | null): YoursOpenMessage | null {
  const s = normalizeScope(scope);
  if (!s) return null;
  const value = readJson(yoursOpenKey(s)) as YoursOpenMessage | null;
  return value && value.scope === s && typeof value.slug === 'string' ? value : null;
}

export function readPlaygroundDraft(
  scope?: string | null,
  slug?: string | null,
): PlaygroundSyncDraft | null {
  const s = normalizeScope(scope);
  if (!s || !slug) return null;
  const value = readJson(playgroundDraftKey(s, slug)) as PlaygroundSyncDraft | null;
  return value && value.scope === s && value.slug === slug && typeof value.code === 'string'
    ? value
    : null;
}

export function readPlaygroundResult(
  scope?: string | null,
  slug?: string | null,
): PlaygroundSyncResult | null {
  const s = normalizeScope(scope);
  if (!s || !slug) return null;
  const value = readJson(playgroundResultKey(s, slug)) as PlaygroundSyncResult | null;
  return value && value.scope === s && value.slug === slug && typeof value.output === 'string'
    ? value
    : null;
}

export function broadcastYoursSync(
  scope?: string | null,
  message?: YoursSyncMessage | null,
): void {
  const channelName = yoursSyncChannel(scope);
  if (!channelName || !message) return;
  try {
    const channel = new BroadcastChannel(channelName);
    channel.postMessage(message);
    channel.close();
  } catch {
    // BroadcastChannel unavailable: the storage event still carries sync.
  }
}

export function publishYoursOpen(scope?: string | null, slug?: string | null): void {
  const s = normalizeScope(scope);
  if (!s || !slug) return;
  const at = Date.now();
  const message: YoursOpenMessage = { scope: s, slug, at };
  writeJson(yoursOpenKey(s), message);
  broadcastYoursSync(s, { type: 'open', scope: s, slug, at });
}

export function savePlaygroundDraft(
  scope?: string | null,
  draft?: Omit<PlaygroundSyncDraft, 'scope'> | null,
): void {
  const s = normalizeScope(scope);
  if (!s || !draft?.slug) return;
  const scoped: PlaygroundSyncDraft = { ...draft, scope: s };
  writeJson(playgroundDraftKey(s, scoped.slug), scoped);
  broadcastYoursSync(s, { type: 'draft', draft: scoped });
}

export function savePlaygroundResult(
  scope?: string | null,
  result?: Omit<PlaygroundSyncResult, 'scope'> | null,
): void {
  const s = normalizeScope(scope);
  if (!s || !result?.slug) return;
  const scoped: PlaygroundSyncResult = { ...result, scope: s };
  writeJson(playgroundResultKey(s, scoped.slug), scoped);
  broadcastYoursSync(s, { type: 'result', result: scoped });
}

export function parsePlaygroundResult(
  raw: string | null,
  scope?: string | null,
): PlaygroundSyncResult | null {
  const s = normalizeScope(scope);
  if (!s || !raw) return null;
  try {
    const value = JSON.parse(raw) as PlaygroundSyncResult;
    return value &&
      value.scope === s &&
      typeof value.output === 'string' &&
      typeof value.slug === 'string'
      ? value
      : null;
  } catch {
    return null;
  }
}

export function parseYoursOpen(
  raw: string | null,
  scope?: string | null,
): YoursOpenMessage | null {
  const s = normalizeScope(scope);
  if (!s || !raw) return null;
  try {
    const value = JSON.parse(raw) as YoursOpenMessage;
    return value && value.scope === s && typeof value.slug === 'string' ? value : null;
  } catch {
    return null;
  }
}
