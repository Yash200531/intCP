'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertBanner,
  AuthField,
  AuthSubmitButton,
  AuthTextInput,
  BACKEND_NEXT_NOTICE,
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
import { useStubSession } from './useStubSession';
import { cn } from '@/lib/utils';

/**
 * Stub submit behaviour shared by every auth form: a brief pending state,
 * then the honest backend-next notice. No network call, no storage, no
 * fake success — nothing is created, sent, changed or signed into.
 */
function useStubSubmit(message: string) {
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const pendingTimers = timers.current;
    return () => pendingTimers.forEach((timer) => clearTimeout(timer));
  }, []);

  const submit = () => {
    setNotice(null);
    setPending(true);
    timers.current.push(
      setTimeout(() => {
        setPending(false);
        setNotice(message);
      }, 450),
    );
  };

  return { pending, notice, submit, clearNotice: () => setNotice(null) };
}

function FormNotice({ notice }: { notice: string | null }) {
  if (!notice) return null;
  return (
    <AlertBanner tone="info" title="Not connected yet">
      {notice}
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
  const session = useStubSession();
  const next = safeNextPath(searchParams.get('next'));
  const { pending, notice, submit } = useStubSubmit(
    `Sign-in isn't connected yet, so you weren't signed in. ${BACKEND_NEXT_NOTICE}`,
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  // Authenticated branch (backend phase): honour a safe ?next= target.
  // With today's stub session this never fires on the live site.
  useEffect(() => {
    if (session.status === 'authenticated') {
      router.replace(next);
    }
  }, [session.status, next, router]);

  const validate = (): FieldErrors => ({
    email: validateEmail(email),
    password: validateRequiredPassword(password),
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstError(nextErrors, ['email', 'password']);
      return;
    }
    submit();
  };

  const signupHref = next === '/profile' ? '/signup' : `/signup?next=${encodeURIComponent(next)}`;

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <FormNotice notice={notice} />
      <EmailField
        value={email}
        onChange={setEmail}
        onBlur={() => setErrors((current) => ({ ...current, email: validateEmail(email) }))}
        error={errors.email}
      />
      <PasswordField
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
      <AuthSubmitButton pending={pending} label="Log in" pendingLabel="Checking…" />
      <SwitchLine prompt="New to intCP?" href={signupHref} linkLabel="Create an account" />
    </form>
  );
}

export function SignupForm() {
  const { pending, notice, submit } = useStubSubmit(
    `Account creation isn't connected yet, so no account was created. ${BACKEND_NEXT_NOTICE}`,
  );

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {
      name: validateName(name),
      username: validateUsername(username),
      email: validateEmail(email),
      password: validateNewPassword(password),
      confirm: validateConfirmPassword(password, confirm),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstError(nextErrors, ['name', 'username', 'email', 'password', 'confirm']);
      return;
    }
    submit();
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <FormNotice notice={notice} />
      <AuthField id="name" label="Full name" error={errors.name}>
        <AuthTextInput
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
        />
      </AuthField>
      <AuthField
        id="username"
        label="Username"
        hint="3–20 letters, numbers or underscores. This becomes your intCP identity."
        error={errors.username}
      >
        <AuthTextInput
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
        />
      </AuthField>
      <EmailField
        value={email}
        onChange={setEmail}
        autoComplete="email"
        onBlur={() => setErrors((current) => ({ ...current, email: validateEmail(email) }))}
        error={errors.email}
      />
      <PasswordField
        id="password"
        name="password"
        label="Password"
        value={password}
        onChange={setPassword}
        onBlur={() => setErrors((current) => ({ ...current, password: validateNewPassword(password) }))}
        autoComplete="new-password"
        hint="At least 8 characters, with a letter and a number."
        error={errors.password}
      />
      <PasswordField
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
      <AuthSubmitButton pending={pending} label="Create account" pendingLabel="Creating…" />
      <p className="text-center text-xs leading-relaxed text-ink-muted-48">
        Creating an account will use this email for sign-in and account emails only.
      </p>
      <SwitchLine prompt="Already have an account?" href="/login" linkLabel="Log in" />
    </form>
  );
}

export function ForgotPasswordForm() {
  const { pending, notice, submit } = useStubSubmit(
    `Password-reset emails aren't connected yet, so no email was sent. ${BACKEND_NEXT_NOTICE}`,
  );

  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FieldErrors = { email: validateEmail(email) };
    setErrors(nextErrors);
    if (nextErrors.email) {
      focusFirstError(nextErrors, ['email']);
      return;
    }
    submit();
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <FormNotice notice={notice} />
      <EmailField
        value={email}
        onChange={setEmail}
        onBlur={() => setErrors((current) => ({ ...current, email: validateEmail(email) }))}
        error={errors.email}
        hint="We'll email a reset link to this address once the backend is wired."
      />
      <AuthSubmitButton pending={pending} label="Email me a reset link" pendingLabel="Sending…" />
      <SwitchLine prompt="Remembered it?" href="/login" linkLabel="Back to log in" />
    </form>
  );
}

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const hasToken = Boolean(searchParams.get('token'));
  const { pending, notice, submit } = useStubSubmit(
    `Password changes aren't connected yet, so your password wasn't changed. ${BACKEND_NEXT_NOTICE}`,
  );

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {
      password: validateNewPassword(password),
      confirm: validateConfirmPassword(password, confirm),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstError(nextErrors, ['password', 'confirm']);
      return;
    }
    submit();
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {hasToken ? (
        <AlertBanner tone="info" title="Reset link received">
          The backend that verifies this link is being wired next, so a new password
          can&rsquo;t be saved here yet.
        </AlertBanner>
      ) : (
        <AlertBanner tone="error" title="No reset token in this link">
          Open this page from the password-reset email instead — the link carries a
          one-time token the backend will check next.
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
        hint="At least 8 characters, with a letter and a number."
        error={errors.password}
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
      <AuthSubmitButton pending={pending} label="Set new password" pendingLabel="Saving…" />
      <SwitchLine prompt="Link expired?" href="/forgot-password" linkLabel="Request a new one" />
    </form>
  );
}

export function ResendVerificationForm() {
  const searchParams = useSearchParams();
  const { pending, notice, submit } = useStubSubmit(
    `Verification emails aren't connected yet, so no email was sent. ${BACKEND_NEXT_NOTICE}`,
  );

  const [email, setEmail] = useState(() => searchParams.get('email') ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FieldErrors = { email: validateEmail(email) };
    setErrors(nextErrors);
    if (nextErrors.email) {
      focusFirstError(nextErrors, ['email']);
      return;
    }
    submit();
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormNotice notice={notice} />
      <EmailField
        value={email}
        onChange={setEmail}
        onBlur={() => setErrors((current) => ({ ...current, email: validateEmail(email) }))}
        error={errors.email}
        hint="Enter the address you signed up with."
      />
      <AuthSubmitButton pending={pending} label="Resend verification email" pendingLabel="Sending…" />
    </form>
  );
}

export function FormSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-5 motion-safe:animate-pulse">
      <div className="h-11 w-full rounded-lg bg-canvas-parchment" />
      <div className="h-11 w-full rounded-lg bg-canvas-parchment" />
      <div className="h-11 w-full rounded-pill bg-canvas-parchment" />
    </div>
  );
}
