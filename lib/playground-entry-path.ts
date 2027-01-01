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
/** Short-lived (120s) signed nav pass minted with the entry pass; only
 *  the /playground/enter hop may consume it. */
export const PLAYGROUND_NAV_COOKIE = "intcp-pg-nav";
export const PLAYGROUND_ENTER_PATH = "/playground/enter";
/** sessionStorage key the enter hop sets in this tab only. */
export const PLAYGROUND_TAB_MARKER_KEY = "intcp-pg-tab";
