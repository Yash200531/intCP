'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BadgeCheck, LogOut } from 'lucide-react';
import LatticeLoader from '@/components/reactbits/LatticeLoader';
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
  title,
  intro,
  children,
  delay = 0,
}: {
  id: string;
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
    <form noValidate onSubmit={onSubmit} className="flex w-full flex-col gap-5">
      <SectionNotice notice={notice} />
      <AuthField id="profileName" label="Name" error={errors.profileName} coffee>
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
          coffee
        />
      </AuthField>
      <AuthField
        id="profileUsername"
        label="Username"
        hint="3–20 letters, numbers or underscores."
        error={errors.profileUsername}
        coffee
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
          coffee
        />
      </AuthField>
      <AuthField
        id="profileEmail"
        label="Email"
        hint="Email changes aren't available here yet — they need a verification email first."
        coffee
        labelAction={
          user.emailVerified ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <BadgeCheck size={14} aria-hidden="true" /> Verified
            </span>
          ) : (
            <span className="text-xs font-medium text-ink-muted-48">Not verified</span>
          )
        }
      >
        <AuthTextInput
          id="profileEmail"
          name="email"
          type="email"
          value={user.email}
          readOnly
          disabled
          aria-describedby="profileEmail-hint"
          coffee
        />
      </AuthField>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="profilePassword" className="text-[15px] font-semibold text-ink">
          Password
        </label>
        <div className="relative">
          <AuthTextInput
            id="profilePassword"
            name="password"
            type="text"
            value="••••••••••"
            readOnly
            disabled
            aria-label="Password, masked. Use Change password to update it."
            coffee
            className="pr-[140px]"
          />
          <a
            href="#security"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-muted-80 underline underline-offset-4 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            Change password
          </a>
        </div>
      </div>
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
    <form noValidate onSubmit={onSubmit} className="flex w-full flex-col gap-5">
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
        coffee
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
        coffee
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
        coffee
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
              <LatticeLoader status="done" size={20} />
              Signed out
            </>
          ) : pending ? (
            <>
              <LatticeLoader status="working" size={20} />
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
  { href: '#details', label: 'Edit profile' },
  { href: '#security', label: 'Security' },
  { href: '#sign-out', label: 'Sign out' },
];

export default function ProfileSections({ user }: { user: AuthUser }) {
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-10 sm:px-6 sm:py-14">
      <header>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          My account
        </h1>
      </header>

      <nav aria-label="Profile sections" className="mt-5 flex gap-6 overflow-x-auto border-b border-hairline">
        {SECTION_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            aria-current={link.href === '#details' ? 'true' : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 text-sm no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              link.href === '#details'
                ? 'border-ink font-semibold text-ink'
                : 'border-transparent font-medium text-ink-muted-80 transition-colors hover:text-ink'
            }`}
          >
            {link.label}
          </a>
        ))}
      </nav>

      <div className="mt-6 flex flex-col gap-6">
        <Section
          id="details"
          title="Personal Info"
          intro="Your name and username as they appear around intCP. Email is managed separately because changes need verification."
          delay={0}
        >
          <div className="mb-6">
            <span
              aria-hidden="true"
              className="inline-flex h-[72px] w-[72px] items-center justify-center rounded-full bg-primary font-display text-2xl font-semibold text-white"
            >
              {initials(user.name)}
            </span>
          </div>
          <DetailsForm user={user} />
        </Section>

        <Section
          id="security"
          title="Security"
          intro="Change your password here. Changing it signs out your other sessions."
          delay={80}
        >
          <SecurityForm />
        </Section>

        <Section
          id="sign-out"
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
