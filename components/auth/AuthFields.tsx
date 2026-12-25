'use client';

import { useState, type InputHTMLAttributes, type ReactNode } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  Info,
  Loader2,
  LockKeyhole,
  Mail,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const inputClassName = (hasError: boolean, coffee = false) =>
  cn(
    coffee
      ? 'h-[52px] w-full min-w-0 rounded-[14px] border bg-neutral-100 px-4 text-base text-ink outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-ink-muted-48 disabled:cursor-not-allowed disabled:opacity-60 sm:text-[15px] dark:bg-white/10'
      : 'h-12 w-full min-w-0 rounded-xl border bg-surface-pearl px-3.5 text-base text-ink outline-none shadow-[0_1px_2px_rgba(28,23,19,0.05)] transition-[border-color,box-shadow] duration-200 placeholder:text-ink-muted-48 focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60 sm:text-[15px]',
    hasError
      ? 'border-red-600 focus-visible:border-red-600 focus-visible:ring-red-600/15 dark:border-red-400 dark:focus-visible:border-red-400'
      : coffee
        ? 'border-transparent hover:bg-neutral-200/70 focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-black/25 dark:hover:bg-white/15 dark:focus-visible:ring-white/40'
        : 'border-hairline hover:border-primary/45 focus-visible:border-primary focus-visible:ring-primary/15',
  );

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** Extra control rendered on the label row (e.g. a "Forgot password?" link). */
  labelAction?: ReactNode;
  /** Coffee variant: bolder label, used only on /login and /signup. */
  coffee?: boolean;
  children: ReactNode;
}

export function AuthField({ id, label, hint, error, labelAction, coffee, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={id}
          className={cn('text-sm font-medium text-ink', coffee && 'text-[15px] font-semibold')}
        >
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
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-start gap-1.5 text-xs leading-relaxed text-red-700 dark:text-red-300"
        >
          <AlertCircle size={13} aria-hidden="true" className="mt-px shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  /** Optional leading icon inside the field (decorative). */
  icon?: LucideIcon;
  /** Coffee variant: grey filled input, no leading icon. */
  coffee?: boolean;
}

export function AuthTextInput({ hasError, className, icon: Icon, coffee, ...props }: TextInputProps) {
  const RenderIcon = coffee ? undefined : Icon;
  const input = (
    <input
      {...props}
      className={cn(inputClassName(Boolean(hasError), coffee), RenderIcon && 'pl-11', className)}
    />
  );
  if (!RenderIcon) return input;
  return (
    <div className="relative">
      <RenderIcon
        size={18}
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted-48"
      />
      {input}
    </div>
  );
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
  /** Show the live requirement checklist instead of the static hint. Display only — validation still runs on submit/blur. */
  strength?: boolean;
  /** Coffee variant: grey filled input, no leading lock icon (eye toggle stays). */
  coffee?: boolean;
}

function StrengthChecklist({ value }: { value: string }) {
  const rules = [
    { label: 'At least 12 characters', met: value.length >= 12 },
    { label: 'One letter', met: /[A-Za-z]/.test(value) },
    { label: 'One number', met: /[0-9]/.test(value) },
  ];
  return (
    <ul aria-label="Password requirements" className="mt-2 flex flex-col gap-1">
      {rules.map((rule) => (
        <li
          key={rule.label}
          className={cn(
            'flex items-center gap-1.5 text-xs leading-relaxed transition-colors duration-200',
            rule.met ? 'text-emerald-700 dark:text-emerald-300' : 'text-ink-muted-48',
          )}
        >
          {rule.met ? (
            <Check size={13} aria-hidden="true" className="shrink-0" />
          ) : (
            <Circle size={13} aria-hidden="true" className="shrink-0" />
          )}
          {rule.label}
        </li>
      ))}
    </ul>
  );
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
  strength,
  coffee,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const showChecklist = Boolean(strength && value.length > 0);
  const describedBy = [hint && !error && !showChecklist ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <AuthField
      id={id}
      label={label}
      hint={showChecklist ? undefined : hint}
      error={error}
      labelAction={labelAction}
      coffee={coffee}
    >
      <div className="relative">
        {!coffee ? (
          <LockKeyhole
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted-48"
          />
        ) : null}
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
          className={cn(inputClassName(Boolean(error), coffee), coffee ? 'pr-12' : 'pl-11 pr-12')}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0.5 inline-flex w-11 items-center justify-center rounded-lg text-ink-muted-48 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {showChecklist ? <StrengthChecklist value={value} /> : null}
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
  /** Coffee variant: grey filled input with no leading icon. */
  coffee?: boolean;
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
  coffee,
}: EmailFieldProps) {
  const describedBy = [hint && !error ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <AuthField id={id} label={label} hint={hint} error={error} coffee={coffee}>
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
        icon={Mail}
        coffee={coffee}
      />
    </AuthField>
  );
}

interface SubmitButtonProps {
  pending: boolean;
  label: string;
  pendingLabel?: string;
  /** Brief success state (check + label) shown after a successful submit. */
  success?: boolean;
  successLabel?: string;
  /** Coffee variant: bright yellow pill with black text, no trailing arrow. */
  coffee?: boolean;
}

export function AuthSubmitButton({ pending, label, pendingLabel, success, successLabel, coffee }: SubmitButtonProps) {
  const busy = pending || Boolean(success);
  return (
    <button
      type="submit"
      disabled={busy}
      aria-busy={pending || undefined}
      data-state={success ? 'success' : pending ? 'pending' : 'idle'}
      className={cn(
        'group inline-flex h-12 w-full items-center justify-center gap-2 rounded-pill px-5 text-base font-semibold no-underline transition-all duration-200 focus-visible:outline-none disabled:cursor-wait disabled:opacity-80 sm:text-[15px]',
        coffee
          ? 'h-[52px] bg-[#FFDD00] text-black hover:bg-[#F2D200] focus-visible:ring-4 focus-visible:ring-black/25 dark:focus-visible:ring-white/50'
          : 'bg-primary text-white shadow-[0_10px_24px_-10px_rgba(194,65,12,0.6)] hover:bg-primary-focus focus-visible:ring-4 focus-visible:ring-primary/25 motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0',
      )}
    >
      {success ? (
        <>
          <Check size={18} aria-hidden="true" className="auth-pop" />
          {successLabel ?? 'Done'}
        </>
      ) : pending ? (
        <>
          <Loader2 size={18} aria-hidden="true" className="motion-safe:animate-spin" />
          {pendingLabel ?? 'Please wait…'}
        </>
      ) : (
        <>
          {label}
          {!coffee ? (
            <ArrowRight
              size={17}
              aria-hidden="true"
              className="transition-transform duration-200 motion-safe:group-hover:translate-x-0.5"
            />
          ) : null}
        </>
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
        'auth-enter flex gap-3 rounded-xl border border-l-[3px] p-4 text-sm leading-relaxed',
        tone === 'error'
          ? 'border-red-300/70 border-l-red-600 bg-red-50 text-red-950 dark:border-red-400/40 dark:bg-red-500/10 dark:text-red-100'
          : tone === 'success'
            ? 'border-emerald-300/70 border-l-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-400/40 dark:bg-emerald-500/10 dark:text-emerald-100'
            : 'border-hairline border-l-primary bg-canvas-parchment/70 text-ink-muted-80',
      )}
    >
      <Icon
        size={18}
        aria-hidden="true"
        className={cn(
          'mt-0.5 shrink-0',
          tone === 'error'
            ? 'text-red-700 dark:text-red-300'
            : tone === 'success'
              ? 'text-emerald-700 dark:text-emerald-300'
              : 'text-primary',
        )}
      />
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={title ? 'mt-0.5' : undefined}>{children}</div>
      </div>
    </div>
  );
}
