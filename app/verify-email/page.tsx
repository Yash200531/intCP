import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import AuthShell from '@/components/auth/AuthShell';
import { FormSkeleton, ResendVerificationForm, VerifyEmailTokenHandler } from '@/components/auth/AuthForms';

export const metadata: Metadata = {
  title: 'Verify your email — intCP',
  description: 'Confirm your email address to finish setting up your intCP account.',
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
  return (
    <AuthShell
      eyebrow="// verify email"
      title="Check your inbox"
      description="We sent a verification link to your email. Open it to confirm your address — the link can only be used once, so request a fresh one if it expires."
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 rounded-xl border border-hairline bg-canvas-parchment/60 p-4 text-sm leading-relaxed text-ink-muted-80">
          <p>
            <span className="font-medium text-ink">No email yet?</span> Check spam or
            promotions, then resend below.
          </p>
          <p>
            <span className="font-medium text-ink">Already verified?</span>{' '}
            <Link
              href="/login"
              className="text-primary underline-offset-4 hover:text-primary-focus hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Log in
            </Link>
          </p>
        </div>
        <Suspense fallback={<FormSkeleton />}>
          <VerifyEmailTokenHandler />
          <ResendVerificationForm />
        </Suspense>
      </div>
    </AuthShell>
  );
}
