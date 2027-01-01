'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertBanner,
  AuthField,
  AuthSubmitButton,
  AuthTextInput,
  EmailField,
  PasswordField,
} from './AuthFields';
import {
  focusFirstError,
  safeNextPath,
  validateConfirmPassword,
  validateEmail,
  validateName,
  validateNewPassword,
  validateRequiredPassword,
  validateUsername,
  type FieldErrors,
} from './auth-validation';
import { authClient } from '@/lib/auth-client';
import { useSession } from './useSession';
import { ArrowLeft, ArrowRight, AtSign, User } from 'lucide-react';
import { cn } from '@/lib/utils';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Cross-browser verification detection: the signup browser has no
 * session (requireEmailVerification), so the verify page cannot rely
 * on getSession() alone. Right after signup we ask the server for a
 * signed poll token (real only for a just-created unverified account,
 * fake otherwise - see lib/verify-poll.ts) and keep it in
 * sessionStorage only, never in the URL. The verify page polls it
 * after the session check; a manual refresh in the same tab keeps
 * sessionStorage, so it is checked there too.
 */
const VERIFY_POLL_STORAGE_KEY = 'intcp-verify-poll-token';

function storeVerifyPollToken(token: unknown) {
  if (typeof token !== 'string' || !token) return;
  try {
    window.sessionStorage.setItem(VERIFY_POLL_STORAGE_KEY, token);
  } catch {
    // Storage unavailable (private mode etc.): session polling still applies.
  }
}

function readVerifyPollToken(): string | null {
  try {
    return window.sessionStorage.getItem(VERIFY_POLL_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Post-verification landing is home by default. safeNextPath's fallback
 * is /profile (kept for login flows that map it themselves), so the
 * verify handlers map /profile - default or explicit, e.g. old resend
 * mails - to / here. External/unsafe targets still fall back via
 * safeNextPath into that same /profile -> / mapping.
 */
function verifyHomeCallback(value: string | null | undefined): string {
  const validated = safeNextPath(value);
  return validated === '/profile' ? '/' : validated;
}

export type Notice = { tone: 'info' | 'error' | 'success'; title: string; message: string };

/** Map a Better Auth client error to a safe, user-facing line. */
export function friendlyAuthError(error: unknown, fallback: string): string {
  const candidate = error as { code?: string; message?: string } | null;
  const code = candidate?.code ?? '';
  if (code.includes('INVALID_EMAIL_OR_PASSWORD') || code.includes('INVALID_USERNAME_OR_PASSWORD')) {
    return 'Incorrect email or password. Check both and try again.';
  }
  if (code.includes('USERNAME_IS_ALREADY_TAKEN')) {
    return 'That username is already taken. Try another one.';
  }
  if (code.includes('USER_ALREADY_EXISTS')) {
    return 'An account with this email already exists. Log in instead.';
  }
  if (code.includes('PASSWORD_TOO_COMMON')) {
    return 'That password is too common or contains your email name. Choose a different one.';
  }
  if (code.includes('INVALID_NEW_PASSWORD')) {
    return 'Use at least 12 characters with a letter and a number, and make it different from your current password.';
  }
  if (code.includes('EMAIL_DOMAIN_NOT_ALLOWED')) {
    return 'Use a permanent email address. Temporary inboxes cannot be used for signup.';
  }
  if (code.includes('ACCOUNT_LOCKED')) {
    return candidate?.message && candidate.message.length <= 180
      ? candidate.message
      : 'This account is locked after too many incorrect login attempts. Raise a request at help@intcp.online to unlock it.';
  }
  if (code.includes('ACCOUNT_BLOCKED')) {
    return candidate?.message && candidate.message.length <= 180
      ? candidate.message
      : 'This account is locked. Raise a request at help@intcp.online to unlock it.';
  }
  if (code.includes('RATE_LIMITED') || code.includes('SIGNUP_TEMPORARILY_BLOCKED')) {
    return 'Too many attempts from this network right now. Wait a bit and try again, or contact help@intcp.online.';
  }
  if (code.includes('PASSWORD_TOO_SHORT')) {
    return 'Use at least 12 characters.';
  }
  if (code.includes('INVALID_PASSWORD') || code.includes('INCORRECT_PASSWORD')) {
    return 'Your current password is incorrect.';
  }
  if (code.includes('EMAIL_NOT_VERIFIED')) {
    return 'Verify your email first. Check your inbox for the verification link — or resend it from the verify page.';
  }
  if ((code.includes('TOKEN') || code.includes('EXPIRED')) && code) {
    return 'This link has expired or was already used. Request a new one.';
  }
  if (
    candidate?.message &&
    candidate.message.length <= 180 &&
    !/fetch|network|econn/i.test(candidate.message)
  ) {
    return candidate.message;
  }
  return fallback;
}

function FormNotice({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  return (
    <AlertBanner tone={notice.tone} title={notice.title}>
      {notice.message}
    </AlertBanner>
  );
}

function fieldLinkClassName() {
  return 'shrink-0 text-sm font-medium text-primary underline-offset-4 transition-colors hover:text-primary-focus hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
}

function SwitchLine({ prompt, href, linkLabel }: { prompt: string; href: string; linkLabel: string }) {
  return (
    <p className="text-center text-sm leading-relaxed text-ink-muted-80">
      {prompt}{' '}
      <Link href={href} className={cn(fieldLinkClassName(), 'font-medium')}>
        {linkLabel}
      </Link>
    </p>
  );
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const session = useSession();
  const nextParam = searchParams.get('next');
  const validatedNext = safeNextPath(nextParam);
  // Login now lands on home by default instead of /profile; an explicit
  // safe ?next= target (e.g. the route guard's) is still honoured.
  const next =
    validatedNext === '/profile' && nextParam !== '/profile' ? '/' : validatedNext;
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  // Already signed in: honour a safe ?next= target.
  useEffect(() => {
    if (session.status === 'authenticated') {
      router.replace(next);
    }
  }, [session.status, next, router]);

  const validate = (): FieldErrors => ({
    email: validateEmail(email),
    password: validateRequiredPassword(password),
  });

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstError(nextErrors, ['email', 'password']);
      return;
    }
    setNotice(null);
    setPending(true);
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (error) {
        // Auto-locked account (5th incorrect attempt, or any later
        // attempt incl. correct password, from any browser/device):
        // dedicated 423 page instead of the banner. The lock itself
        // is server-side per account; manual blocks keep the banner.
        const errorCode = (error as { code?: string }).code ?? '';
        if (errorCode.includes('ACCOUNT_LOCKED')) {
          router.replace('/account-locked');
          return;
        }
        setNotice({
          tone: 'error',
          title: "Couldn't log in",
          message: friendlyAuthError(error, 'Log-in failed. Please try again.'),
        });
        return;
      }
      setDone(true);
      await wait(350);
      router.replace(next);
      router.refresh();
    } catch {
      setNotice({
        tone: 'error',
        title: "Couldn't log in",
        message: 'Something went wrong while logging in. Please try again.',
      });
    } finally {
      setPending(false);
    }
  };

  const signupHref =
    next === '/' || next === '/profile' ? '/signup' : `/signup?next=${encodeURIComponent(next)}`;

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <FormNotice notice={notice} />
      <EmailField coffee
        value={email}
        onChange={setEmail}
        onBlur={() => setErrors((current) => ({ ...current, email: validateEmail(email) }))}
        error={errors.email}
      />
      <PasswordField coffee
        id="password"
        name="password"
        label="Password"
        value={password}
        onChange={setPassword}
        onBlur={() => setErrors((current) => ({ ...current, password: validateRequiredPassword(password) }))}
        autoComplete="current-password"
        error={errors.password}
        labelAction={
          <Link href="/forgot-password" className={fieldLinkClassName()}>
            Forgot password?
          </Link>
        }
      />
      <AuthSubmitButton coffee pending={pending} label="Log in" pendingLabel="Checking…" success={done} successLabel="Welcome back" />
      <SwitchLine prompt="New to intCP?" href={signupHref} linkLabel="Create an account" />
    </form>
  );
}

export function SignupForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [step, setStep] = useState<1 | 2>(1);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const focusFieldSoon = (id: string) => {
    window.setTimeout(() => document.getElementById(id)?.focus(), 0);
  };

  // Step 1 (name, username, email) gates Continue with the same
  // validators and inline errors the single-page form used; values
  // stay in state, so Back from step 2 loses nothing.
  const advanceToStep2 = () => {
    const step1Errors: FieldErrors = {
      name: validateName(name),
      username: validateUsername(username),
      email: validateEmail(email),
    };
    setErrors((current) => ({ ...current, ...step1Errors }));
    if (Object.values(step1Errors).some(Boolean)) {
      focusFirstError(step1Errors, ['name', 'username', 'email']);
      return;
    }
    setNotice(null);
    setStep(2);
    focusFieldSoon('password');
  };

  const backToStep1 = () => {
    setStep(1);
    focusFieldSoon('name');
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Enter anywhere on step 1 advances to step 2 instead of submitting.
    if (step === 1) {
      advanceToStep2();
      return;
    }
    const nextErrors: FieldErrors = {
      name: validateName(name),
      username: validateUsername(username),
      email: validateEmail(email),
      password: validateNewPassword(password),
      confirm: validateConfirmPassword(password, confirm),
    };
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.username || nextErrors.email) {
      setStep(1);
      focusFirstError(nextErrors, ['name', 'username', 'email']);
      return;
    }
    if (nextErrors.password || nextErrors.confirm) {
      focusFirstError(nextErrors, ['password', 'confirm']);
      return;
    }
    setNotice(null);
    setPending(true);
    try {
      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        username: username.trim(),
        displayUsername: username.trim(),
      });
      if (error) {
        const code = (error as { code?: string }).code ?? '';
        if (code.includes('USERNAME_IS_ALREADY_TAKEN')) {
          setErrors((current) => ({ ...current, username: 'That username is already taken.' }));
          setStep(1);
        } else if (code.includes('USER_ALREADY_EXISTS')) {
          setErrors((current) => ({ ...current, email: 'An account with this email already exists.' }));
          setStep(1);
        }
        setNotice({
          tone: 'error',
          title: "Couldn't create your account",
          message: friendlyAuthError(error, 'Account creation failed. Please try again.'),
        });
        return;
      }
      setDone(true);
      // Signed poll token for cross-browser verify detection (see
      // VERIFY_POLL_STORAGE_KEY above). Best-effort only: any failure
      // here just falls back to the session check on the verify page
      // and must never block the signup flow.
      try {
        const pollResponse = await fetch('/api/verify-poll/issue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() }),
        });
        if (pollResponse.ok) {
          const pollBody = (await pollResponse.json().catch(() => null)) as
            | { token?: unknown }
            | null;
          storeVerifyPollToken(pollBody?.token);
        }
      } catch {
        // No poll token: verify page still checks the session as before.
      }
      await wait(350);
      // Pending until verified: no session exists yet, so send the user
      // to the verify page (with the address prefilled for resend).
      router.replace(`/verify-email?email=${encodeURIComponent(email.trim())}`);
    } catch {
      setNotice({
        tone: 'error',
        title: "Couldn't create your account",
        message: 'Something went wrong while creating your account. Please try again.',
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormNotice notice={notice} />
      <p className="text-center text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted-48">
        Step {step} of 2
      </p>
      {step === 1 ? (
        <>
        <AuthField coffee id="name" label="Full name" error={errors.name}>
          <AuthTextInput coffee
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => setErrors((current) => ({ ...current, name: validateName(name) }))}
            placeholder="Your name"
            aria-invalid={Boolean(errors.name) || undefined}
            aria-describedby={errors.name ? 'name-error' : undefined}
            hasError={Boolean(errors.name)}
            icon={User}
          />
        </AuthField>
        <AuthField coffee
          id="username"
          label="Username"
          hint="3–20 letters, numbers or underscores. This becomes your intCP identity."
          error={errors.username}
        >
          <AuthTextInput coffee
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            onBlur={() => setErrors((current) => ({ ...current, username: validateUsername(username) }))}
            placeholder="yourname"
            aria-invalid={Boolean(errors.username) || undefined}
            aria-describedby={errors.username ? 'username-error' : 'username-hint'}
            hasError={Boolean(errors.username)}
            icon={AtSign}
          />
        </AuthField>
        <EmailField coffee
          value={email}
          onChange={setEmail}
          autoComplete="email"
          onBlur={() => setErrors((current) => ({ ...current, email: validateEmail(email) }))}
          error={errors.email}
        />
        <button
          type="button"
          onClick={advanceToStep2}
          className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-pill bg-[#c2410c] px-5 text-base font-semibold text-white transition-colors hover:bg-[#9a3412] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/35 sm:text-[15px]"
        >
          Continue
          <ArrowRight size={17} aria-hidden="true" />
        </button>
        <p className="text-center text-xs leading-relaxed text-ink-muted-48">
          Creating an account will use this email for sign-in and account emails only.
        </p>
        <SwitchLine prompt="Already have an account?" href="/login" linkLabel="Log in" />
        </>
      ) : (
        <>
        <PasswordField coffee
          id="password"
          name="password"
          label="Password"
          value={password}
          onChange={setPassword}
          onBlur={() => setErrors((current) => ({ ...current, password: validateNewPassword(password) }))}
          autoComplete="new-password"
          hint="At least 12 characters, with a letter and a number."
          error={errors.password}
          strength
        />
        <PasswordField coffee
          id="confirm"
          name="confirm"
          label="Confirm password"
          value={confirm}
          onChange={setConfirm}
          onBlur={() =>
            setErrors((current) => ({ ...current, confirm: validateConfirmPassword(password, confirm) }))
          }
          autoComplete="new-password"
          error={errors.confirm}
        />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={backToStep1}
            className="inline-flex h-[52px] shrink-0 items-center gap-2 rounded-pill border border-hairline bg-surface-pearl px-5 text-base font-semibold text-ink transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 sm:text-[15px]"
          >
            <ArrowLeft size={17} aria-hidden="true" />
            Back
          </button>
          <div className="min-w-0 flex-1">
            <AuthSubmitButton coffee pending={pending} label="Create account" pendingLabel="Creating…" success={done} successLabel="Account created" />
          </div>
        </div>
        <p className="text-center text-xs leading-relaxed text-ink-muted-48">
          Creating an account will use this email for sign-in and account emails only.
        </p>
        <SwitchLine prompt="Already have an account?" href="/login" linkLabel="Log in" />
        </>
      )}
    </form>
  );
}
export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FieldErrors = { email: validateEmail(email) };
    setErrors(nextErrors);
    if (nextErrors.email) {
      focusFirstError(nextErrors, ['email']);
      return;
    }
    setNotice(null);
    setPending(true);
    try {
      const { error } = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        setNotice({
          tone: 'error',
          title: "Couldn't send the reset link",
          message: friendlyAuthError(error, 'Could not request a reset link. Please try again.'),
        });
        return;
      }
      setNotice({
        tone: 'success',
        title: 'Check your email',
        message:
          'If an account exists for that email, a reset link is on its way. It can only be used once — request a new one if it expires.',
      });
      setDone(true);
      setTimeout(() => setDone(false), 2600);
    } catch {
      setNotice({
        tone: 'error',
        title: "Couldn't send the reset link",
        message: 'Something went wrong while requesting the reset link. Please try again.',
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <FormNotice notice={notice} />
      <EmailField coffee
        value={email}
        onChange={setEmail}
        onBlur={() => setErrors((current) => ({ ...current, email: validateEmail(email) }))}
        error={errors.email}
      />
      <AuthSubmitButton coffee pending={pending} label="Email me a reset link" pendingLabel="Sending…" success={done} successLabel="Link sent" />
      <SwitchLine prompt="Remembered it?" href="/login" linkLabel="Back to log in" />
    </form>
  );
}

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const hasToken = Boolean(token);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [done, setDone] = useState(false);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) {
      setNotice({
        tone: 'error',
        title: 'No reset token in this link',
        message: 'Open this page from the password-reset email, or request a new link below.',
      });
      return;
    }
    const nextErrors: FieldErrors = {
      password: validateNewPassword(password),
      confirm: validateConfirmPassword(password, confirm),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstError(nextErrors, ['password', 'confirm']);
      return;
    }
    setNotice(null);
    setPending(true);
    try {
      const { error } = await authClient.resetPassword({
        token,
        newPassword: password,
      });
      if (error) {
        setNotice({
          tone: 'error',
          title: "Couldn't set a new password",
          message: friendlyAuthError(error, 'This reset link could not be used. Request a new one below.'),
        });
        return;
      }
      setDone(true);
      setPassword('');
      setConfirm('');
      setNotice({
        tone: 'success',
        title: 'Password updated',
        message: 'Your password has changed. Log in with your new password.',
      });
    } catch {
      setNotice({
        tone: 'error',
        title: "Couldn't set a new password",
        message: 'Something went wrong while saving your new password. Please try again.',
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {hasToken ? (
        <AlertBanner tone="info" title="Reset link received">
          This link still works. Choose a new password below — the link can only be
          used once.
        </AlertBanner>
      ) : (
        <AlertBanner tone="error" title="No reset token in this link">
          Open this page from the password-reset email instead — the link carries a
          one-time token. Request a new one if yours expired.
        </AlertBanner>
      )}
      <FormNotice notice={notice} />
      <PasswordField
        id="password"
        name="password"
        label="New password"
        value={password}
        onChange={setPassword}
        onBlur={() => setErrors((current) => ({ ...current, password: validateNewPassword(password) }))}
        autoComplete="new-password"
        hint="At least 12 characters, with a letter and a number."
        error={errors.password}
        strength
      />
      <PasswordField
        id="confirm"
        name="confirm"
        label="Confirm new password"
        value={confirm}
        onChange={setConfirm}
        onBlur={() =>
          setErrors((current) => ({ ...current, confirm: validateConfirmPassword(password, confirm) }))
        }
        autoComplete="new-password"
        error={errors.confirm}
      />
      <AuthSubmitButton pending={pending} label="Set new password" pendingLabel="Saving…" success={done} successLabel="Password updated" />
      {done ? (
        <SwitchLine prompt="Password saved." href="/login" linkLabel="Log in with your new password" />
      ) : (
        <SwitchLine prompt="Link expired?" href="/forgot-password" linkLabel="Request a new one" />
      )}
    </form>
  );
}


export function VerifyEmailTokenHandler() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const callbackURL = verifyHomeCallback(searchParams.get('callbackURL'));
  const [notice, setNotice] = useState<Notice | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    let cancelled = false;
    (async () => {
      try {
        const { error } = await authClient.verifyEmail({ query: { token, callbackURL } });
        if (cancelled) return;
        if (error) {
          setNotice({
            tone: 'error',
            title: 'This verification link does not work',
            message: friendlyAuthError(
              error,
              'This link has expired or was already used. Request a fresh link below.',
            ),
          });
          return;
        }
        router.replace(callbackURL);
        router.refresh();
      } catch {
        if (!cancelled) {
          setNotice({
            tone: 'error',
            title: 'This verification link does not work',
            message: 'Something went wrong while verifying. Request a fresh link below.',
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, callbackURL, router]);

  if (!token) return null;

  return (
    <FormNotice
      notice={
        notice ?? {
          tone: 'info',
          title: 'Verifying your email…',
          message: 'Confirming your email address — this only takes a moment.',
        }
      }
    />
  );
}

export function VerifyEmailAutoRedirect() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const callbackURL = verifyHomeCallback(searchParams.get('callbackURL'));
  const started = useRef(false);

  useEffect(() => {
    // With a token in the URL, VerifyEmailTokenHandler owns verification
    // and the redirect (unchanged behaviour).
    if (token || started.current) return;
    let cancelled = false;

    const check = async () => {
      if (cancelled || started.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const { data } = await authClient.getSession();
        if (cancelled || started.current) return;
        const user = data?.user as { emailVerified?: boolean } | undefined;
        if (user && Boolean(user.emailVerified)) {
          started.current = true;
          router.replace(callbackURL);
          router.refresh();
          return;
        }
      } catch {
        // Session check failed (network/DB): fall through to the poll
        // token below, and keep retrying on the next poll/focus.
      }
      // No verified session in THIS browser. After signup here there is
      // never a session (requireEmailVerification), so also poll the
      // signed token from signup: it answers true only once the address
      // was verified in any browser/device. Fake/tampered/expired
      // tokens always answer false - never redirect on a guess.
      if (cancelled || started.current) return;
      const pollToken = readVerifyPollToken();
      if (!pollToken) return;
      try {
        const pollResponse = await fetch('/api/verify-poll/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: pollToken }),
        });
        if (!pollResponse.ok || cancelled || started.current) return;
        const pollBody = (await pollResponse.json().catch(() => null)) as
          | { verified?: unknown }
          | null;
        if (pollBody?.verified === true && !cancelled && !started.current) {
          started.current = true;
          router.replace(callbackURL);
          router.refresh();
        }
      } catch {
        // Poll failed (network): keep waiting for the next cycle.
      }
    };

    // Runs on mount, so a manual refresh is checked immediately; then
    // polls + focus/visibility checks catch verification completed in
    // another tab (e.g. the emailed link) without a refresh.
    void check();
    const interval = window.setInterval(() => {
      void check();
    }, 4000);
    const onFocus = () => {
      void check();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void check();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [token, callbackURL, router]);

  return null;
}

export function ResendVerificationForm() {
  const searchParams = useSearchParams();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [email, setEmail] = useState(() => searchParams.get('email') ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FieldErrors = { email: validateEmail(email) };
    setErrors(nextErrors);
    if (nextErrors.email) {
      focusFirstError(nextErrors, ['email']);
      return;
    }
    setNotice(null);
    setPending(true);
    try {
      const { error } = await authClient.sendVerificationEmail({
        email: email.trim(),
        callbackURL: '/',
      });
      if (error) {
        setNotice({
          tone: 'error',
          title: "Couldn't resend the email",
          message: friendlyAuthError(error, 'Could not resend the verification email. Please try again.'),
        });
        return;
      }
      setDone(true);
      setTimeout(() => setDone(false), 2600);
      setNotice({
        tone: 'success',
        title: 'Verification email requested',
        message:
          'If an account exists and still needs verification, a fresh link is on its way. Check spam or promotions if it does not arrive.',
      });
    } catch {
      setNotice({
        tone: 'error',
        title: "Couldn't resend the email",
        message: 'Something went wrong while resending the verification email. Please try again.',
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormNotice notice={notice} />
      <EmailField coffee
        value={email}
        onChange={setEmail}
        onBlur={() => setErrors((current) => ({ ...current, email: validateEmail(email) }))}
        error={errors.email}
        hint="Enter the address you signed up with."
      />
      <AuthSubmitButton coffee pending={pending} label="Resend verification email" pendingLabel="Sending…" success={done} successLabel="Requested" />
    </form>
  );
}

export function FormSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-5 motion-safe:animate-pulse">
      <div className="h-12 w-full rounded-xl bg-canvas-parchment" />
      <div className="h-12 w-full rounded-xl bg-canvas-parchment" />
      <div className="h-12 w-full rounded-pill bg-canvas-parchment" />
    </div>
  );
}
