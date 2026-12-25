'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { safeNextPath } from './auth-validation';

interface CoffeeNextSwitchLinkProps {
  prompt: string;
  label: string;
  /** Fallback href used when there is no usable ?next= (also the Suspense fallback). */
  defaultHref: string;
}

/**
 * Top-right switch link for the (now static) /login page. Mirrors the old
 * server-side logic exactly: an explicit safe ?next= is carried over to
 * /signup, while the default landing (home, or the safeNextPath fallback
 * /profile without an explicit ?next=/profile) links plainly to /signup.
 * Auth behaviour is unchanged — LoginForm already handled the redirect
 * target on the client; this only restores the same href after hydration.
 */
export default function CoffeeNextSwitchLink({
  prompt,
  label,
  defaultHref,
}: CoffeeNextSwitchLinkProps) {
  const nextParam = useSearchParams().get('next');
  const validatedNext = safeNextPath(nextParam);
  const next =
    validatedNext === '/profile' && nextParam !== '/profile' ? '/' : validatedNext;
  const href =
    next === '/' || next === '/profile'
      ? defaultHref
      : `${defaultHref}?next=${encodeURIComponent(next)}`;

  return (
    <p className="text-sm text-ink-muted-80">
      {prompt}{' '}
      <Link
        href={href}
        className="font-semibold text-ink underline underline-offset-4 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        {label}
      </Link>
    </p>
  );
}
