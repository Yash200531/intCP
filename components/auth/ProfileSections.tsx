'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { AlertBanner, AuthField, AuthSubmitButton, AuthTextInput, BACKEND_NEXT_NOTICE, PasswordField } from './AuthFields';
import {
  focusFirstError,
  validateConfirmPassword,
  validateName,
  validateNewPassword,
  validateRequiredPassword,
  validateUsername,
  type FieldErrors,
} from './auth-validation';
import type { StubUser } from './useStubSession';

/** Same stub behaviour as the auth forms: pending, then the honest notice. */
function useStubNotice(message: string) {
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

  return { pending, notice, submit };
}

function SectionNotice({ notice }: { notice: string | null }) {
  if (!notice) return null;
  return (
    <AlertBanner tone="info" title="Not connected yet">
      {notice}
    </AlertBanner>
  );
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function Section({
  id,
  eyebrow,
  title,
  intro,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="docs-card scroll-mt-24 p-6 sm:p-8">
      <p className="font-mono text-xs text-ink-muted-48">{eyebrow}</p>
      <h2 id={`${id}-heading`} className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">
        {title}
      </h2>
      <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted-80">{intro}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function DetailsForm({ user }: { user: StubUser }) {
  const { pending, notice, submit } = useStubNotice(
    `Profile changes aren't saved yet, so nothing was updated. ${BACKEND_NEXT_NOTICE}`,
  );
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {
      profileName: validateName(name),
      profileUsername: validateUsername(username),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstError(nextErrors, ['profileName', 'profileUsername']);
      return;
    }
    submit();
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex max-w-[520px] flex-col gap-5">
      <SectionNotice notice={notice} />
      <AuthField id="profileName" label="Full name" error={errors.profileName}>
        <AuthTextInput
          id="profileName"
          name="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => setErrors((current) => ({ ...current, profileName: validateName(name) }))}
          aria-invalid={Boolean(errors.profileName) || undefined}
          aria-describedby={errors.profileName ? 'profileName-error' : undefined}
          hasError={Boolean(errors.profileName)}
        />
      </AuthField>
      <AuthField
        id="profileUsername"
        label="Username"
        hint="3–20 letters, numbers or underscores."
        error={errors.profileUsername}
      >
        <AuthTextInput
          id="profileUsername"
          name="username"
          type="text"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          onBlur={() =>
            setErrors((current) => ({ ...current, profileUsername: validateUsername(username) }))
          }
          aria-invalid={Boolean(errors.profileUsername) || undefined}
          aria-describedby={errors.profileUsername ? 'profileUsername-error' : 'profileUsername-hint'}
          hasError={Boolean(errors.profileUsername)}
        />
      </AuthField>
      <AuthField
        id="profileEmail"
        label="Email address"
        hint="Email changes arrive with the backend — they will need a verification email first."
      >
        <AuthTextInput
          id="profileEmail"
          name="email"
          type="email"
          value={user.email}
          readOnly
          disabled
          aria-describedby="profileEmail-hint"
        />
      </AuthField>
      <AuthSubmitButton pending={pending} label="Save changes" pendingLabel="Saving…" />
    </form>
  );
}

function SecurityForm() {
  const { pending, notice, submit } = useStubNotice(
    `Password changes aren't connected yet, so your password wasn't changed. ${BACKEND_NEXT_NOTICE}`,
  );
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const validateNext = (value: string): string | undefined => {
    const strength = validateNewPassword(value);
    if (strength) return strength;
    if (current && value === current) return 'Choose a different password from your current one.';
    return undefined;
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {
      currentPassword: validateRequiredPassword(current),
      newPassword: validateNext(next),
      confirmPassword: validateConfirmPassword(next, confirm),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstError(nextErrors, ['currentPassword', 'newPassword', 'confirmPassword']);
      return;
    }
    submit();
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex max-w-[520px] flex-col gap-5">
      <SectionNotice notice={notice} />
      <PasswordField
        id="currentPassword"
        name="currentPassword"
        label="Current password"
        value={current}
        onChange={setCurrent}
        onBlur={() =>
          setErrors((errorsNow) => ({ ...errorsNow, currentPassword: validateRequiredPassword(current) }))
        }
        autoComplete="current-password"
        error={errors.currentPassword}
      />
      <PasswordField
        id="newPassword"
        name="newPassword"
        label="New password"
        value={next}
        onChange={setNext}
        onBlur={() => setErrors((errorsNow) => ({ ...errorsNow, newPassword: validateNext(next) }))}
        autoComplete="new-password"
        hint="At least 8 characters, with a letter and a number."
        error={errors.newPassword}
      />
      <PasswordField
        id="confirmPassword"
        name="confirmPassword"
        label="Confirm new password"
        value={confirm}
        onChange={setConfirm}
        onBlur={() =>
          setErrors((errorsNow) => ({
            ...errorsNow,
            confirmPassword: validateConfirmPassword(next, confirm),
          }))
        }
        autoComplete="new-password"
        error={errors.confirmPassword}
      />
      <AuthSubmitButton pending={pending} label="Change password" pendingLabel="Changing…" />
      <p className="text-sm leading-relaxed text-ink-muted-48">
        Active sessions will be listed here once accounts are live, so you can sign out of
        devices you no longer use.
      </p>
    </form>
  );
}

function SignOutAction() {
  const { pending, notice, submit } = useStubNotice(
    `Sign-out isn't connected yet — there is no session to end in this frontend preview. ${BACKEND_NEXT_NOTICE}`,
  );

  return (
    <div className="flex flex-col gap-4">
      <SectionNotice notice={notice} />
      <p className="max-w-[520px] text-[15px] leading-relaxed text-ink-muted-80">
        Signing out ends your session on this device. Saved problems and progress stay
        tied to your account for your next sign-in.
      </p>
      <div className="max-w-[220px]">
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          aria-busy={pending || undefined}
          className="inline-flex h-11 w-full items-center justify-center rounded-pill border border-hairline bg-surface-pearl px-5 text-[15px] font-medium text-ink transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </div>
  );
}

const SECTION_LINKS = [
  { href: '#details', label: 'Profile details' },
  { href: '#security', label: 'Security' },
  { href: '#sign-out', label: 'Sign out' },
];

export default function ProfileSections({ user }: { user: StubUser }) {
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden="true"
          className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary font-display text-xl font-semibold text-white"
        >
          {initials(user.name)}
        </span>
        <div className="min-w-0">
          <p className="font-mono text-xs text-ink-muted-48">{"// your profile"}</p>
          <h1 className="mt-0.5 truncate font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {user.name}
          </h1>
          <p className="mt-0.5 truncate text-sm text-ink-muted-80">
            @{user.username} · {user.email}
          </p>
        </div>
      </header>

      <nav aria-label="Profile sections" className="mt-8 flex flex-wrap gap-2">
        {SECTION_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="inline-flex h-9 items-center rounded-pill border border-hairline bg-surface-pearl px-4 text-sm font-medium text-ink no-underline transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {link.label}
          </a>
        ))}
      </nav>

      <div className="mt-6 flex flex-col gap-6">
        <Section
          id="details"
          eyebrow="// profile details"
          title="Profile details"
          intro="Your name and username as they appear around intCP. Email is managed separately because changes need verification."
        >
          <DetailsForm user={user} />
        </Section>

        <Section
          id="security"
          eyebrow="// security"
          title="Security"
          intro="Change your password here. Sessions and sign-in alerts arrive with the backend."
        >
          <SecurityForm />
        </Section>

        <Section
          id="sign-out"
          eyebrow="// session"
          title="Sign out"
          intro="End your session on this device."
        >
          <SignOutAction />
          <p className="mt-6 text-sm leading-relaxed text-ink-muted-48">
            Still exploring?{' '}
            <Link
              href="/problems"
              className="text-primary underline-offset-4 hover:text-primary-focus hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Browse walkthroughs
            </Link>{' '}
            — no account needed.
          </p>
        </Section>
      </div>
    </div>
  );
}
