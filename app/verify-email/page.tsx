import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { BadgeCheck, Inbox } from 'lucide-react';
import CoffeeAuthShell from '@/components/auth/CoffeeAuthShell';
import AuthPageFrame from '@/components/pilots/AuthPageFrame';
import {
  FormSkeleton,
  ResendVerificationForm,
  VerifyEmailAutoRedirect,
  VerifyEmailTokenHandler,
} from '@/components/auth/AuthForms';

export const metadata: Metadata = {
  title: 'Verify your email — intCP',
  description: 'Confirm your email address to finish setting up your intCP account.',
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
  return (
    <AuthPageFrame><CoffeeAuthShell
      title="Check your inbox"
      description="We sent a verification link to your email. Open it to confirm your address — the link can only be used once, so request a fresh one if it expires."
      switchPrompt="Already verified?"
      switchHref="/login"
      switchLabel="Log in"
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 rounded-xl border border-hairline bg-canvas-parchment/60 p-4 text-sm leading-relaxed text-ink-muted-80 sm:p-5">
          <p className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Inbox size={17} aria-hidden="true" />
            </span>
            <span>
              <span className="font-semibold text-ink">No email yet?</span> Check spam or
              promotions, then resend below.
            </span>
          </p>
          <p className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <BadgeCheck size={17} aria-hidden="true" />
            </span>
            <span>
              <span className="font-semibold text-ink">Already verified?</span> You will be
              taken straight in automatically — refreshing this page also checks. Still
              stuck?{' '}
            <Link
              href="/login"
              className="text-primary underline-offset-4 hover:text-primary-focus hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Log in
            </Link>
            </span>
          </p>
        </div>
        <Suspense fallback={<FormSkeleton />}>
          <VerifyEmailTokenHandler />
          <VerifyEmailAutoRedirect />
          <ResendVerificationForm />
        </Suspense>
      </div>
    </CoffeeAuthShell></AuthPageFrame>
  );
}
