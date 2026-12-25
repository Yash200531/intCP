/**
 * Bundled common-password rejection (Phase 5 hardening).
 *
 * Pure data + checks, safe to import from both the browser validation
 * (components/auth/auth-validation.ts) and the server (lib/auth.ts).
 * No third-party service: the list ships with the repo.
 *
 * A password is "common" when, lowercased, it is in the bundled list,
 * or when stripping trailing digits/separators lands on a listed base
 * (so Password123!, password2024 and the like are caught too), or when
 * it is an obvious pattern (all one repeated character, or a long
 * keyboard/alphabet sequence). This is a blocklist, not a strength
 * meter: length + letter + digit rules still apply separately.
 */

const COMMON_PASSWORDS = new Set([
  "password", "password1", "password12", "password123", "password1234",
  "password12345", "password2024", "password2025", "password2026",
  "passw0rd", "passw0rd123", "p@ssw0rd", "p@ssword123",
  "123456", "1234567", "12345678", "123456789", "1234567890",
  "12345678901", "123456789012", "1234567890123", "0123456789",
  "111111", "11111111", "1111111111", "111111111111",
  "000000", "00000000", "000000000000",
  "123123123", "123123123123", "112233445566",
  "qwerty", "qwerty123", "qwerty1234", "qwerty12345", "qwerty123456",
  "qwertyuiop", "qwertyuiop123",
  "asdfghjkl", "asdfghjkl123", "zxcvbnm123", "zxcvbnm123456",
  "abcd1234", "abcdefgh", "abcdefgh123", "abcdefghijkl",
  "iloveyou", "iloveyou1", "iloveyou12", "iloveyou123", "iloveyou1234",
  "letmein", "letmein123", "letmein12345",
  "admin", "admin1", "admin12", "admin123", "admin1234", "admin12345",
  "admin123456", "administrator",
  "welcome", "welcome1", "welcome12", "welcome123", "welcome1234",
  "welcome12345",
  "monkey", "monkey123", "monkey123456",
  "dragon", "dragon123", "dragon123456",
  "football", "football1", "football12", "football123", "football1234",
  "baseball1", "baseball123",
  "sunshine", "sunshine1", "sunshine12", "sunshine123",
  "master", "master123", "master1234", "master123456",
  "shadow", "shadow123", "shadow123456",
  "superman", "superman1", "superman12", "superman123",
  "batman123", "batman123456",
  "trustno1", "trustno123",
  "hello123", "hello1234", "hello12345",
  "login123", "login12345",
  "changeme", "changeme123",
  "secret123", "secret1234", "secret12345",
  "computer", "computer123", "internet123",
  "google123", "google12345", "yahoo12345",
  "freedom123", "freedom1234", "whatever123", "whatever1234",
  "killer123", "hunter123", "hunter12345",
  "charlie123", "thomas123", "jordan123", "michael123", "michael12345",
  "jennifer123",
  "123qweasd", "123qweasd123", "qazwsxedc", "qazwsxedc123",
  "1qaz2wsx", "1qaz2wsx3edc", "q1w2e3r4", "q1w2e3r4t5",
  "a123456789", "aaa111", "aaa111aaa111",
  "abc123456789", "abcd12345678", "abcd123456789",
  "p123456789", "pass123456", "pass1234567", "pass12345678",
  "pass123456789",
  "intcp12345", "intcp123456",
]);

const KEYBOARD_ROWS = [
  "1234567890",
  "qwertyuiop",
  "asdfghjkl",
  "zxcvbnm",
  "abcdefghijklmnopqrstuvwxyz",
];

function isSequence(value: string): boolean {
  if (value.length < 12) return false;
  for (const row of KEYBOARD_ROWS) {
    if (row.includes(value) || row.split("").reverse().join("").includes(value)) {
      return true;
    }
  }
  return false;
}

function stripTrailingNoise(value: string): string {
  return value.replace(/[\d!@#$%^&*._-]+$/u, "");
}

/** True when the password is bundled-common or an obvious pattern. */
export function isCommonPassword(password: string): boolean {
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) return true;
  const stripped = stripTrailingNoise(lower);
  if (stripped && stripped !== lower && COMMON_PASSWORDS.has(stripped)) return true;
  // All one repeated character (111111111111, aaaaaaaaaaaa).
  if (lower.length >= 12 && new Set(lower).size === 1) return true;
  // Long keyboard / alphabet sequences (123456789012, qwertyuiop1234...).
  if (isSequence(lower)) return true;
  // Digits-only with a letter swapped in is still covered above via
  // COMMON_PASSWORDS for the realistic cases; keep this cheap.
  return false;
}

/**
 * Full new-password rule shared by client and server:
 * 12+ chars, at least one letter and one number, not common.
 * Returns a user-facing message, or undefined when acceptable.
 * Extra personal-token check (email local part) is server-side only.
 */
export function newPasswordProblem(password: string): string | undefined {
  if (!password) return "Choose a password.";
  if (password.length < 12) return "Use at least 12 characters.";
  if (!/[A-Za-z]/.test(password)) return "Add at least one letter.";
  if (!/[0-9]/.test(password)) return "Add at least one number.";
  if (isCommonPassword(password)) {
    return "That password is too common. Choose a less obvious one.";
  }
  return undefined;
}
