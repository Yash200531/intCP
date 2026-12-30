import type { Metadata } from 'next';
import { Suspense } from 'react';
import AuthShell from '@/components/auth/AuthShell';
import AuthPageFrame from '@/components/pilots/AuthPageFrame';
import { FormSkeleton, ResetPasswordForm } from '@/components/auth/AuthForms';

export const metadata: Metadata = {
  title: 'Set a new password — intCP',
  description: 'Choose a new password for your intCP account from a reset link.',
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthPageFrame><AuthShell
      title="Set a new password"
      description="Choose a new password for your account from the reset email link."
    >
      <Suspense fallback={<FormSkeleton />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell></AuthPageFrame>
  );
}
