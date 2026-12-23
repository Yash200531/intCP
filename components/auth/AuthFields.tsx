'use client';

import { useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Info, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const inputClassName = (hasError: boolean) =>
  cn(
    'h-11 w-full min-w-0 rounded-lg border bg-surface-pearl px-3 text-[15px] text-ink outline-none transition-colors placeholder:text-ink-muted-48 focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60',
    hasError
      ? 'border-red-600 focus-visible:border-red-600 dark:border-red-400 dark:focus-visible:border-red-400'
      : 'border-hairline focus-visible:border-primary',
  );

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** Extra control rendered on the label row (e.g. a "Forgot password?" link). */
  labelAction?: ReactNode;
  children: ReactNode;
}

export function AuthField({ id, label, hint, error, labelAction, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        {labelAction}
      </div>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-ink-muted-48">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs leading-relaxed text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function AuthTextInput({ hasError, className, ...props }: TextInputProps) {
  return <input {...props} className={cn(inputClassName(Boolean(hasError)), className)} />;
}

interface PasswordFieldProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  autoComplete: string;
  hint?: string;
  error?: string;
  labelAction?: ReactNode;
  placeholder?: string;
}

export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  autoComplete,
  hint,
  error,
  labelAction,
  placeholder,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const describedBy = [hint && !error ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <AuthField id={id} label={label} hint={hint} error={error} labelAction={labelAction}>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={cn(inputClassName(Boolean(error)), 'pr-11')}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-1 inline-flex w-9 items-center justify-center rounded-md text-ink-muted-48 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
    </AuthField>
  );
}

interface EmailFieldProps {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  hint?: string;
  autoComplete?: string;
  placeholder?: string;
}

export function EmailField({
  id = 'email',
  name = 'email',
  label = 'Email address',
  value,
  onChange,
  onBlur,
  error,
  hint,
  autoComplete = 'email',
  placeholder = 'you@example.com',
}: EmailFieldProps) {
  const describedBy = [hint && !error ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <AuthField id={id} label={label} hint={hint} error={error}>
      <AuthTextInput
        id={id}
        name={name}
        type="email"
        inputMode="email"
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        hasError={Boolean(error)}
      />
    </AuthField>
  );
}

interface SubmitButtonProps {
  pending: boolean;
  label: string;
  pendingLabel?: string;
}

export function AuthSubmitButton({ pending, label, pendingLabel }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-pill bg-primary px-5 text-[15px] font-medium text-white no-underline transition-colors hover:bg-primary-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? (
        <>
          <Loader2 size={17} aria-hidden="true" className="motion-safe:animate-spin" />
          {pendingLabel ?? 'Please wait…'}
        </>
      ) : (
        label
      )}
    </button>
  );
}

type AlertTone = 'info' | 'error' | 'success';

interface AlertBannerProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
}

export function AlertBanner({ tone = 'info', title, children }: AlertBannerProps) {
  const Icon = tone === 'error' ? AlertCircle : tone === 'success' ? CheckCircle2 : Info;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex gap-3 rounded-xl border border-l-[3px] p-4 text-sm leading-relaxed',
        tone === 'error'
          ? 'border-hairline border-l-red-600 bg-surface-pearl text-ink'
          : 'border-hairline border-l-primary bg-surface-pearl text-ink-muted-80',
      )}
    >
      <Icon
        size={18}
        aria-hidden="true"
        className={cn('mt-0.5 shrink-0', tone === 'error' ? 'text-red-700 dark:text-red-300' : 'text-primary')}
      />
      <div>
        {title ? <p className="font-medium text-ink">{title}</p> : null}
        <div className={title ? 'mt-0.5' : undefined}>{children}</div>
      </div>
    </div>
  );
}

/** The one honest line every stub submit ends with. */
export const BACKEND_NEXT_NOTICE =
  'This is the finished frontend — backend wiring (sign-in, sessions and email) is the next step. Nothing was sent, saved or signed into.';
