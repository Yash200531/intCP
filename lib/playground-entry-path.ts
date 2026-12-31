/**
 * Shared path/cookie constants for the /playground entry gate.
 *
 * Pure strings with no imports, so client components can use them too
 * (lib/playground-entry.ts holds the server-only signing logic).
 *
 * Flow: every in-site "Playground" button links to PLAYGROUND_ENTRY_PATH
 * (a plain anchor / prefetch-disabled Link, never bare /playground).
 * The route handler at app/yours/playground-entry validates the login
 * session, sets the signed entry cookie (path-scoped to /playground),
 * and redirects to plain /playground. Opening /playground directly —
 * typed URL, bookmark, another profile — has no valid cookie and gets
 * the 419 Page Expired screen from app/playground/page.tsx.
 */
export const PLAYGROUND_ENTRY_COOKIE = "intcp-pg-entry";
export const PLAYGROUND_ENTRY_PATH = "/yours/playground-entry";
export const PLAYGROUND_DESTINATION = "/playground";
