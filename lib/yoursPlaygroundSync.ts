/**
 * Same-browser sync between /yours1 (the pilot Yours page) and the
 * full-code playground in another tab.
 *
 * /yours1 publishes the slug of whichever problem is open; the playground
 * tab imports that problem's template (resuming any saved draft for it),
 * keeps draft code/input in localStorage per slug, and — only on a
 * successful run — saves the output back under a per-slug result key.
 * /yours1 reads that result key and listens for storage / BroadcastChannel
 * updates, so the saved run appears in the /yours1 tab without a reload.
 *
 * Everything is same-origin, same-browser state: no code or output leaves
 * the device, and nothing here touches the account saved-problems store.
 */

export const YOURS_OPEN_KEY = 'intcp:yours1-open';
export const YOURS_SYNC_CHANNEL = 'intcp-yours1-sync';
export const PLAYGROUND_RESULT_PREFIX = 'intcp:playground-result:';
export const PLAYGROUND_DRAFT_PREFIX = 'intcp:playground-draft:';

export interface YoursOpenMessage {
  slug: string;
  at: number;
}

export interface PlaygroundSyncDraft {
  slug: string;
  code: string;
  input: string;
  at: number;
}

export interface PlaygroundSyncResult {
  slug: string;
  output: string;
  input: string;
  elapsedMs?: number;
  runAt: number;
}

export type YoursSyncMessage =
  | { type: 'open'; slug: string; at: number }
  | { type: 'draft'; draft: PlaygroundSyncDraft }
  | { type: 'result'; result: PlaygroundSyncResult };

export function playgroundResultKey(slug: string): string {
  return `${PLAYGROUND_RESULT_PREFIX}${slug}`;
}

export function playgroundDraftKey(slug: string): string {
  return `${PLAYGROUND_DRAFT_PREFIX}${slug}`;
}

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full/blocked: sync is a convenience, never a hard failure.
  }
}

export function readYoursOpen(): YoursOpenMessage | null {
  const value = readJson(YOURS_OPEN_KEY) as YoursOpenMessage | null;
  return value && typeof value.slug === 'string' ? value : null;
}

export function readPlaygroundDraft(slug: string): PlaygroundSyncDraft | null {
  const value = readJson(playgroundDraftKey(slug)) as PlaygroundSyncDraft | null;
  return value && typeof value.code === 'string' ? value : null;
}

export function readPlaygroundResult(slug: string): PlaygroundSyncResult | null {
  const value = readJson(playgroundResultKey(slug)) as PlaygroundSyncResult | null;
  return value && typeof value.output === 'string' ? value : null;
}

export function broadcastYoursSync(message: YoursSyncMessage): void {
  try {
    const channel = new BroadcastChannel(YOURS_SYNC_CHANNEL);
    channel.postMessage(message);
    channel.close();
  } catch {
    // BroadcastChannel unavailable: the storage event still carries sync.
  }
}

export function publishYoursOpen(slug: string): void {
  const at = Date.now();
  writeJson(YOURS_OPEN_KEY, { slug, at } satisfies YoursOpenMessage);
  broadcastYoursSync({ type: 'open', slug, at });
}

export function savePlaygroundDraft(draft: PlaygroundSyncDraft): void {
  writeJson(playgroundDraftKey(draft.slug), draft);
  broadcastYoursSync({ type: 'draft', draft });
}

export function savePlaygroundResult(result: PlaygroundSyncResult): void {
  writeJson(playgroundResultKey(result.slug), result);
  broadcastYoursSync({ type: 'result', result });
}

export function parsePlaygroundResult(raw: string | null): PlaygroundSyncResult | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as PlaygroundSyncResult;
    return value && typeof value.output === 'string' && typeof value.slug === 'string'
      ? value
      : null;
  } catch {
    return null;
  }
}

export function parseYoursOpen(raw: string | null): YoursOpenMessage | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as YoursOpenMessage;
    return value && typeof value.slug === 'string' ? value : null;
  } catch {
    return null;
  }
}
