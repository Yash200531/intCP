/**
 * Generic per-message limits for intCP support inbox messages.
 *
 * Shared by the server (lib/inbox.ts cleanBody) and the client
 * composers (GhostComposer's counter/send guard), so the numbers
 * can never drift between the UI and the API.
 *
 * The rule Yash asked for is a word count for USER messages: at
 * most 75 words per message (whitespace-separated), counted per
 * message - not cumulative. Within the existing allowance of
 * 2 user messages until an admin reply, two full messages can
 * therefore total up to 150 words before that lock applies. The
 * 4000-character cap is the pre-existing hard server body-size
 * sanity cap, kept alongside the word rule for user messages so
 * one giant token cannot bypass the limits. Admin replies have
 * no limit - neither the word rule nor the character cap is
 * enforced on them.
 *
 * The playground failure-report prefill fits inside 75 words:
 * JavaPlayground clips its failure summary to at most 280 characters
 * and 61 words, leaving room for its longest prefix (6 words) and
 * longest suggestion suffix (8 words) - well within the user cap.
 */
export const SUPPORT_MESSAGE_MAX_WORDS = 75;
export const SUPPORT_MESSAGE_MAX_CHARS = 4000;
