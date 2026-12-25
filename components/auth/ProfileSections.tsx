'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AtSign, BadgeCheck, Check, Loader2, LogOut, User } from 'lucide-react';
import { AlertBanner, AuthField, AuthSubmitButton, AuthTextInput, PasswordField } from './AuthFields';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
import { friendlyAuthError, type Notice } from './AuthForms';
import { authClient } from '@/lib/auth-client';
import {
  focusFirstError,
  validateConfirmPassword,
  validateName,
  validateNewPassword,
  validateRequiredPassword,
  validateUsername,
  type FieldErrors,
} from './auth-validation';
import type { AuthUser } from './useSession';

function SectionNotice({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  return (
    <AlertBanner tone={notice.tone} title={notice.title}>
      {notice.message}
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
  delay = 0,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
  delay?: number;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="docs-card auth-enter scroll-mt-24 p-6 sm:p-8"
      style={{ animationDelay: `${delay}ms` }}
    >
      <p className="font-mono text-xs text-ink-muted-48">{eyebrow}</p>
      <h2 id={`${id}-heading`} className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">
        {title}
      </h2>
      <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted-80">{intro}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function DetailsForm({ user }: { user: AuthUser }) {
  const router = useRouter();
  const { refetch } = authClient.useSession();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.displayUsername ?? user.username);
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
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
    setNotice(null);
    setPending(true);
    try {
      const { error } = await authClient.updateUser({
        name: name.trim(),
        username: username.trim(),
        displayUsername: username.trim(),
      });
      if (error) {
        const code = (error as { code?: string }).code ?? '';
        if (code.includes('USERNAME_IS_ALREADY_TAKEN')) {
          setErrors((current) => ({ ...current, profileUsername: 'That username is already taken.' }));
        }
        setNotice({
          tone: 'error',
          title: "Couldn't save your profile",
          message: friendlyAuthError(error, 'Your profile could not be updated. Please try again.'),
        });
        return;
      }
      setDone(true);
      setTimeout(() => setDone(false), 2600);
      setNotice({
        tone: 'success',
        title: 'Profile saved',
        message: 'Your name and username are updated.',
      });
      await refetch();
      router.refresh();
    } catch {
      setNotice({
        tone: 'error',
        title: "Couldn't save your profile",
        message: 'Something went wrong while saving. Please try again.',
      });
    } finally {
      setPending(false);
    }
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
          icon={User}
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
          icon={AtSign}
        />
      </AuthField>
      <AuthField
        id="profileEmail"
        label="Email address"
        hint="Email changes aren't available here yet — they need a verification email first."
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
      <AuthSubmitButton pending={pending} label="Save changes" pendingLabel="Saving…" success={done} successLabel="Saved" />
    </form>
  );
}

function SecurityForm() {
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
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

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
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
    setNotice(null);
    setPending(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword: current,
        newPassword: next,
        revokeOtherSessions: true,
      });
      if (error) {
        setNotice({
          tone: 'error',
          title: "Couldn't change your password",
          message: friendlyAuthError(error, 'Your password could not be changed. Please try again.'),
        });
        return;
      }
      setDone(true);
      setTimeout(() => setDone(false), 2600);
      setCurrent('');
      setNext('');
      setConfirm('');
      setNotice({
        tone: 'success',
        title: 'Password changed',
        message: 'Your password is updated, and your other sessions were signed out.',
      });
    } catch {
      setNotice({
        tone: 'error',
        title: "Couldn't change your password",
        message: 'Something went wrong while changing your password. Please try again.',
      });
    } finally {
      setPending(false);
    }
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
        hint="At least 12 characters, with a letter and a number."
        error={errors.newPassword}
        strength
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
      <AuthSubmitButton pending={pending} label="Change password" pendingLabel="Changing…" success={done} successLabel="Password changed" />
      <p className="text-sm leading-relaxed text-ink-muted-48">
        For your safety, changing your password signs out your other sessions.
      </p>
    </form>
  );
}

function SignOutAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const handleSignOut = async () => {
    setNotice(null);
    setPending(true);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        setNotice({
          tone: 'error',
          title: "Couldn't sign out",
          message: friendlyAuthError(error, 'Sign-out failed. Please try again.'),
        });
        return;
      }
      setDone(true);
      await wait(650);
      router.replace('/login');
      router.refresh();
    } catch {
      setNotice({
        tone: 'error',
        title: "Couldn't sign out",
        message: 'Something went wrong while signing out. Please try again.',
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <SectionNotice notice={notice} />
      <p className="max-w-[520px] text-[15px] leading-relaxed text-ink-muted-80">
        Signing out ends your session on this device. Saved problems and progress stay
        tied to your account for your next sign-in.
      </p>
      <div className="max-w-[260px]">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={pending || done}
          aria-busy={pending || undefined}
          data-state={done ? 'success' : pending ? 'pending' : 'idle'}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-pill border border-hairline bg-surface-pearl px-5 text-base font-semibold text-ink transition-colors duration-200 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-wait disabled:opacity-80 sm:text-[15px]"
        >
          {done ? (
            <>
              <Check size={18} aria-hidden="true" className="auth-pop" />
              Signed out
            </>
          ) : pending ? (
            <>
              <Loader2 size={18} aria-hidden="true" className="motion-safe:animate-spin" />
              Signing out…
            </>
          ) : (
            <>
              <LogOut size={17} aria-hidden="true" />
              Sign out
            </>
          )}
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

export default function ProfileSections({ user }: { user: AuthUser }) {
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden="true"
          className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary font-display text-xl font-semibold text-white"
        >
          {initials(user.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs text-primary">{"// your profile"}</p>
          <div className="mt-0.5 flex min-w-0 items-center gap-2">
            <h1 className="truncate font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              {user.name}
            </h1>
            {user.emailVerified ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-pill border border-emerald-600/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <BadgeCheck size={13} aria-hidden="true" />
                Email verified
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-sm text-ink-muted-80">
            {user.username ? <>@{user.displayUsername ?? user.username} · {user.email}</> : user.email}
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
          delay={0}
        >
          <DetailsForm user={user} />
        </Section>

        <Section
          id="security"
          eyebrow="// security"
          title="Security"
          intro="Change your password here. Changing it signs out your other sessions."
          delay={80}
        >
          <SecurityForm />
        </Section>

        <Section
          id="sign-out"
          eyebrow="// session"
          title="Sign out"
          intro="End your session on this device."
          delay={160}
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
