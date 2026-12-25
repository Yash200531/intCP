import { newPasswordProblem } from '@/lib/common-passwords';
import { isDisposableEmail } from '@/lib/disposable-emails';

export type FieldErrors = Record<string, string | undefined>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_]{2,19}$/;

export function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return 'Enter your email address.';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address, like you@example.com.';
  if (isDisposableEmail(email)) {
    return 'Use a permanent email address. Temporary inboxes cannot be used.';
  }
  return undefined;
}

export function validateRequiredPassword(value: string): string | undefined {
  if (!value) return 'Enter your password.';
  return undefined;
}

/** Rules for choosing a new password (signup, reset, change). */
export function validateNewPassword(value: string): string | undefined {
  // Shared with the server (lib/common-passwords.ts): 12+ chars, a
  // letter and a number, and not a bundled common password.
  return newPasswordProblem(value);
}

export function validateConfirmPassword(
  password: string,
  confirm: string,
): string | undefined {
  if (!confirm) return 'Re-enter the same password.';
  if (confirm !== password) return 'Passwords do not match.';
  return undefined;
}

export function validateName(value: string): string | undefined {
  const name = value.trim();
  if (!name) return 'Enter your name.';
  if (name.length < 2) return 'Enter at least 2 characters.';
  if (name.length > 60) return 'Use at most 60 characters.';
  return undefined;
}

export function validateUsername(value: string): string | undefined {
  const username = value.trim();
  if (!username) return 'Choose a username.';
  if (!USERNAME_PATTERN.test(username)) {
    return 'Use 3–20 letters, numbers or underscores, starting with a letter or number.';
  }
  return undefined;
}

/**
 * Only same-site absolute paths are honoured as post-login targets.
 * Anything else (external URLs, protocol-relative URLs, backslashes)
 * falls back so a crafted ?next= can never leave intCP.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value) return '/profile';
  if (!value.startsWith('/')) return '/profile';
  if (value.startsWith('//') || value.startsWith('/\\')) return '/profile';
  if (/[\s\\]/.test(value)) return '/profile';
  return value;
}

/** Move keyboard focus to the first field (in the given order) with an error. */
export function focusFirstError(errors: FieldErrors, order: string[]): void {
  for (const id of order) {
    if (errors[id]) {
      document.getElementById(id)?.focus();
      return;
    }
  }
}
